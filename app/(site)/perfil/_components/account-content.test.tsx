import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";

import type { WixMember } from "@/lib/wix/members-auth";
import type { MemberOrder } from "@/types/member-order";

const session = vi.hoisted(() => ({
  member: {} as WixMember,
  logout: vi.fn(async () => {}),
  refresh: vi.fn(async () => {}),
}));
vi.mock("@/lib/wix/member-context", () => ({
  useMember: () => ({
    status: { state: "member", member: session.member },
    logout: session.logout,
    refresh: session.refresh,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

import { clearSession, setSessionTokens } from "@/lib/wix/client";

import { AccountContent } from "./account-content";

const ANA: WixMember = {
  id: "member-1",
  loginEmail: "ana@exemplo.com",
  profile: { nickname: "Ana Souza" },
};

const ORDER: MemberOrder = {
  id: "order-1",
  number: "10042",
  createdDate: "2026-12-01T15:04:05.000Z",
  status: "APPROVED",
  paymentStatus: "PAID",
  fulfillmentStatus: "NOT_FULFILLED",
  items: [
    { id: "line-1", name: "Os Contos do Planta 1", quantity: 2 },
    { id: "line-2", name: "Necroplanta", quantity: 1 },
  ],
  total: { amount: "374.87", currency: "BRL" },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

/** Deixa a busca dos pedidos (token → rota → JSON) terminar dentro do `act`. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function mount() {
  root = createRoot(container);
  await act(async () => root.render(<AccountContent />));
  await settle();
}

function text() {
  return (container.textContent ?? "").replace(/ /g, " ");
}

function buttonNamed(name: string) {
  return [...container.querySelectorAll("button")].find((button) => button.textContent?.includes(name));
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  session.member = ANA;
  session.logout.mockClear();
  session.refresh.mockClear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  // Sessão de membro válida: o token sai do armazenamento, sem ir à Wix.
  setSessionTokens({ accessToken: "member-token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  clearSession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AccountContent", () => {
  it("mostra o nome e o e-mail de quem está logado e o botão Sair", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ orders: [] }));

    await mount();

    expect(container.querySelector("h1")?.textContent).toBe("Minha conta");
    expect(text()).toContain("Ana Souza");
    expect(text()).toContain("ana@exemplo.com");

    await act(async () => buttonNamed("Sair")?.click());
    expect(session.logout).toHaveBeenCalledOnce();
  });

  it("sem nome no cadastro, mostra o e-mail no lugar", async () => {
    session.member = { loginEmail: "ana@exemplo.com", profile: { nickname: null } };
    fetchMock.mockResolvedValue(jsonResponse({ orders: [] }));

    await mount();

    const lines = [...container.querySelectorAll("section[aria-label='Seus dados'] p")].map((p) => p.textContent);
    expect(lines).toEqual(["ana@exemplo.com"]);
  });

  it("lista os pedidos com número, data, situação, itens e total", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ orders: [ORDER] }));

    await mount();

    const [input, init] = fetchMock.mock.calls[0];
    expect(String(input)).toBe("/api/member/orders");
    expect(new Headers(init?.headers).get("Authorization")).toBe("member-token");

    const card = container.querySelector("article");
    expect(card?.querySelector("h3")?.textContent).toBe("Pedido nº 10042");
    expect(card?.querySelector("time")?.getAttribute("dateTime")).toBe("2026-12-01T15:04:05.000Z");
    expect(text()).toContain("1 de dezembro de 2026");
    expect(text()).toContain("Pago");
    expect(text()).toContain("Aguardando envio");
    expect(text()).toContain("Os Contos do Planta 1");
    expect(text()).toContain("Qtd. 2");
    expect(text()).toContain("Necroplanta");
    expect(text()).toContain("R$ 374,87");
  });

  it("sem pedidos, mostra o estado vazio com o caminho para o catálogo", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ orders: [] }));

    await mount();

    expect(text()).toContain("Você ainda não fez pedidos com esta conta");
    expect(container.querySelector("a[href='/catalogo']")?.textContent).toBe("Ver catálogo");
  });

  it("quando o servidor ainda não consulta a Wix, avisa sem oferecer tentar de novo", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "unavailable" }, 503));

    await mount();

    expect(text()).toContain("A lista de pedidos ainda não está disponível");
    expect(buttonNamed("Tentar de novo")).toBeUndefined();
  });

  it("em falha da consulta deixa tentar de novo", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: "upstream" }, 502));
    fetchMock.mockResolvedValueOnce(jsonResponse({ orders: [ORDER] }));

    await mount();
    expect(text()).toContain("Não conseguimos carregar seus pedidos agora.");

    await act(async () => buttonNamed("Tentar de novo")?.click());
    await settle();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(text()).toContain("Pedido nº 10042");
  });

  it("quando a Wix não reconhece mais a sessão, refaz a checagem e oferece entrar de novo", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "unauthenticated" }, 401));

    await mount();

    expect(session.refresh).toHaveBeenCalledOnce();
    expect(text()).toContain("Sua sessão expirou. Entre de novo para ver seus pedidos.");
    expect(container.querySelector("a[href='/login?redirect=%2Fperfil']")?.textContent).toBe("Entrar");
    expect(buttonNamed("Tentar de novo")).toBeUndefined();
  });

  it("sem sessão de membro no navegador, não chama a rota e refaz a checagem", async () => {
    clearSession();

    await mount();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(session.refresh).toHaveBeenCalledOnce();
    expect(text()).toContain("Sua sessão expirou.");
  });
});
