// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `server-only` lança fora do servidor; a rota e o que ela usa são de servidor.
vi.mock("server-only", () => ({}));

import { WIX_API_BASE } from "@/lib/wix/config";

import { GET } from "./route";

/**
 * A rota roda de ponta a ponta com os módulos reais: só a Wix (o `fetch`
 * global) e a chave de API (o ambiente) são simulados.
 */
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const MEMBER_URL = `${WIX_API_BASE}/members/v1/members/my`;
const SEARCH_URL = `${WIX_API_BASE}/ecom/v1/orders/search`;

const WIX_ORDER = {
  id: "order-1",
  number: "10042",
  createdDate: "2026-12-01T15:04:05.000Z",
  status: "APPROVED",
  paymentStatus: "PAID",
  fulfillmentStatus: "FULFILLED",
  currency: "BRL",
  lineItems: [{ id: "line-1", productName: { original: "Os Contos do Planta 1" }, quantity: 1 }],
  priceSummary: { total: { amount: "134.89" } },
};

type WixStub = { memberStatus?: number; searchStatus?: number; orders?: unknown };

function stubWix({ memberStatus = 200, searchStatus = 200, orders = [WIX_ORDER] }: WixStub = {}) {
  const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
    async (input) => {
      const url = String(input);
      if (url === MEMBER_URL) {
        return memberStatus === 200
          ? jsonResponse({ member: { id: "member-1" } })
          : jsonResponse({ message: "nope" }, memberStatus);
      }
      if (url === SEARCH_URL) {
        return searchStatus === 200 ? jsonResponse({ orders }) : jsonResponse({ message: "boom" }, searchStatus);
      }
      throw new Error(`Unexpected request to ${url}`);
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function requestOrders(authorization?: string) {
  return GET(
    new Request("http://localhost/api/member/orders", {
      headers: authorization ? { Authorization: authorization } : {},
    }),
  );
}

function searchCalls(fetchMock: ReturnType<typeof stubWix>) {
  return fetchMock.mock.calls.filter(([input]) => String(input) === SEARCH_URL);
}

beforeEach(() => {
  vi.stubEnv("WIX_ADMIN_API_KEY", "admin-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/member/orders", () => {
  it("sem token responde 401 sem consultar a Wix", async () => {
    const fetchMock = stubWix();

    const res = await requestOrders();

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "unauthenticated" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("token que a Wix não reconhece como de membro responde 401 e não busca pedidos", async () => {
    const fetchMock = stubWix({ memberStatus: 403 });

    const res = await requestOrders("visitor-token");

    expect(res.status).toBe(401);
    expect(searchCalls(fetchMock)).toHaveLength(0);
  });

  it("devolve os pedidos do membro que a Wix confirmou, sem cache", async () => {
    const fetchMock = stubWix();

    const res = await requestOrders("member-token");

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await res.json()).toEqual({
      orders: [
        {
          id: "order-1",
          number: "10042",
          createdDate: "2026-12-01T15:04:05.000Z",
          status: "APPROVED",
          paymentStatus: "PAID",
          fulfillmentStatus: "FULFILLED",
          items: [{ id: "line-1", name: "Os Contos do Planta 1", quantity: 1 }],
          total: { amount: "134.89", currency: "BRL" },
        },
      ],
    });

    // O token do navegador só vai à Wix para dizer de quem ele é; a busca
    // usa a chave do servidor e o ID que a Wix respondeu.
    const [memberCall] = fetchMock.mock.calls.filter(([input]) => String(input) === MEMBER_URL);
    expect(new Headers(memberCall[1]?.headers).get("Authorization")).toBe("member-token");
    const [searchCall] = searchCalls(fetchMock);
    expect(new Headers(searchCall[1]?.headers).get("Authorization")).toBe("admin-key");
    expect(JSON.parse(String(searchCall[1]?.body)).search.filter["buyerInfo.memberId"]).toEqual({
      $eq: "member-1",
    });
  });

  it("sem a chave de API no servidor responde 503", async () => {
    vi.stubEnv("WIX_ADMIN_API_KEY", "");
    stubWix();

    const res = await requestOrders("member-token");

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
  });

  it.each([
    ["ao confirmar o membro", { memberStatus: 500 }],
    ["na busca de pedidos", { searchStatus: 500 }],
    ["com resposta fora do formato de uma busca", { orders: "nenhum" }],
  ])("falha da Wix %s responde 502", async (_case, stub: WixStub) => {
    stubWix(stub);

    const res = await requestOrders("member-token");

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "upstream" });
  });
});
