// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `server-only` lança fora do servidor; o módulo testado é só de servidor.
vi.mock("server-only", () => ({}));

import { WixAdminNotConfiguredError } from "./admin-client";
import { WixApiError } from "./client";
import { WIX_API_BASE, WIX_METASITE_ID } from "./config";
import { resolveMemberId, searchMemberOrders } from "./member-orders";

/** Mesmo padrão de `ecom.test.ts`: `fetch` global mockado, módulos reais. */
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

type FetchArgs = [input: RequestInfo | URL, init?: RequestInit];

/** Pedido como a Search Orders da Wix devolve (recorte dos exemplos da doc). */
const WIX_ORDER = {
  id: "order-1",
  number: "10042",
  createdDate: "2026-12-01T15:04:05.000Z",
  status: "APPROVED",
  paymentStatus: "PAID",
  fulfillmentStatus: "NOT_FULFILLED",
  currency: "BRL",
  buyerInfo: { memberId: "member-1", contactId: "contact-1", email: "ana@exemplo.com" },
  lineItems: [
    {
      id: "line-1",
      productName: { original: "Os Contos do Planta 1" },
      quantity: 2,
      price: { amount: "119.99", formattedAmount: "R$ 119,99" },
    },
  ],
  priceSummary: {
    subtotal: { amount: "239.98", formattedAmount: "R$ 239,98" },
    total: { amount: "254.88", formattedAmount: "R$ 254,88" },
  },
};

describe("resolveMemberId", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pergunta à Wix de quem é o token e devolve o ID do membro", async () => {
    const fetchMock = vi.fn(async (...[input, init]: FetchArgs) => {
      expect(String(input)).toBe(`${WIX_API_BASE}/members/v1/members/my`);
      expect(new Headers(init?.headers).get("Authorization")).toBe("member-token");
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      return jsonResponse({ member: { id: "member-1", loginEmail: "ana@exemplo.com" } });
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveMemberId("member-token")).resolves.toBe("member-1");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("devolve null quando a Wix diz que o token não é de um membro", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          { message: "Missing site member id", details: { applicationError: { code: "PERMISSION_DENIED" } } },
          403,
        ),
      ),
    );

    await expect(resolveMemberId("visitor-token")).resolves.toBeNull();
  });

  it("lança em falha transitória da Wix, que não diz nada sobre quem pede", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ message: "unavailable" }, 503)));

    await expect(resolveMemberId("member-token")).rejects.toBeInstanceOf(WixApiError);
  });
});

describe("searchMemberOrders", () => {
  beforeEach(() => {
    vi.stubEnv("WIX_ADMIN_API_KEY", "admin-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function stubSearch(response: Response) {
    const fetchMock = vi.fn<(...args: FetchArgs) => Promise<Response>>(async () => response);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("busca como administrador só os pedidos do membro, dos mais novos aos mais antigos", async () => {
    const fetchMock = stubSearch(jsonResponse({ orders: [WIX_ORDER] }));

    await searchMemberOrders("member-1");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [input, init] = fetchMock.mock.calls[0];
    expect(String(input)).toBe(`${WIX_API_BASE}/ecom/v1/orders/search`);
    expect(init?.method).toBe("POST");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("admin-key");
    expect(headers.get("wix-site-id")).toBe(WIX_METASITE_ID);
    expect(JSON.parse(String(init?.body))).toEqual({
      search: {
        filter: {
          "buyerInfo.memberId": { $eq: "member-1" },
          status: { $in: ["APPROVED", "PENDING", "CANCELED"] },
        },
        sort: [{ fieldName: "createdDate", order: "DESC" }],
        cursorPaging: { limit: 100 },
      },
    });
  });

  it("traduz o pedido da Wix para o recorte que a conta mostra", async () => {
    stubSearch(jsonResponse({ orders: [WIX_ORDER] }));

    await expect(searchMemberOrders("member-1")).resolves.toEqual([
      {
        id: "order-1",
        number: "10042",
        createdDate: "2026-12-01T15:04:05.000Z",
        status: "APPROVED",
        paymentStatus: "PAID",
        fulfillmentStatus: "NOT_FULFILLED",
        items: [{ id: "line-1", name: "Os Contos do Planta 1", quantity: 2 }],
        total: { amount: "254.88", currency: "BRL" },
      },
    ]);
  });

  it("prefere o nome do item na língua do comprador e aceita número de pedido numérico", async () => {
    stubSearch(
      jsonResponse({
        orders: [
          {
            ...WIX_ORDER,
            number: 10042,
            lineItems: [{ productName: { original: "Yanayag", translated: "Yanayag (pré-venda)" }, quantity: 1 }],
          },
        ],
      }),
    );

    const [order] = await searchMemberOrders("member-1");

    expect(order.number).toBe("10042");
    expect(order.items).toEqual([{ id: "item-0", name: "Yanayag (pré-venda)", quantity: 1 }]);
  });

  it("devolve lista vazia quando a Wix omite `orders`", async () => {
    stubSearch(jsonResponse({ metadata: { count: 0, hasNext: false } }));

    await expect(searchMemberOrders("member-1")).resolves.toEqual([]);
  });

  it("status que o site não conhece e total sem moeda viram null, sem derrubar a lista", async () => {
    stubSearch(
      jsonResponse({
        orders: [{ ...WIX_ORDER, paymentStatus: "SOMETHING_NEW", fulfillmentStatus: 7, currency: undefined }],
      }),
    );

    const [order] = await searchMemberOrders("member-1");

    expect(order.paymentStatus).toBeNull();
    expect(order.fulfillmentStatus).toBeNull();
    expect(order.status).toBe("APPROVED");
    expect(order.total).toBeNull();
  });

  it("deixa de fora só o pedido sem o que a Wix garante, com registro no log", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    stubSearch(
      jsonResponse({
        orders: [
          { ...WIX_ORDER, id: "order-broken", lineItems: [{ productName: {}, quantity: 1 }] },
          WIX_ORDER,
        ],
      }),
    );

    const orders = await searchMemberOrders("member-1");

    expect(orders.map((order) => order.id)).toEqual(["order-1"]);
    expect(consoleError).toHaveBeenCalledOnce();
    expect(String(consoleError.mock.calls[0][0])).toContain("order-broken");
    consoleError.mockRestore();
  });

  it("avisa no log quando o membro tem mais pedidos do que a busca traz", async () => {
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stubSearch(jsonResponse({ orders: [WIX_ORDER], metadata: { count: 1, hasNext: true } }));

    await expect(searchMemberOrders("member-1")).resolves.toHaveLength(1);
    expect(consoleWarn).toHaveBeenCalledOnce();
    consoleWarn.mockRestore();
  });

  it("lança quando a resposta da Wix não tem o formato de uma busca", async () => {
    stubSearch(jsonResponse({ orders: "nenhum" }));

    await expect(searchMemberOrders("member-1")).rejects.toThrow();
  });

  it("sem a chave de API lança antes de chamar a Wix", async () => {
    vi.stubEnv("WIX_ADMIN_API_KEY", "");
    const fetchMock = stubSearch(jsonResponse({ orders: [] }));

    await expect(searchMemberOrders("member-1")).rejects.toBeInstanceOf(WixAdminNotConfiguredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("propaga a recusa da Wix como WixApiError", async () => {
    stubSearch(jsonResponse({ message: "read order: permission denied" }, 403));

    const error = await searchMemberOrders("member-1").catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(WixApiError);
    expect((error as WixApiError).status).toBe(403);
  });
});
