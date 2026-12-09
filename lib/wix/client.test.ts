import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSession,
  getMemberAccessToken,
  isMember,
  isTransientWixFailure,
  onSessionChangedElsewhere,
  requestRedirectUrl,
  setSessionTokens,
  wixApiRequest,
} from "./client";
import { WIX_API_BASE, WIX_CLIENT_ID } from "./config";

const OAUTH_TOKEN_URL = `${WIX_API_BASE}/oauth2/token`;

type FetchMock = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** Entrega ao mock só os pedidos de token; qualquer outra chamada responde com
 * o `Authorization` que recebeu — é como se observa, pela API pública, qual
 * token o cliente usou. */
function stubTokenEndpoint(tokenEndpoint: FetchMock) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === OAUTH_TOKEN_URL) return tokenEndpoint(input, init);
    return new Response(JSON.stringify(new Headers(init?.headers).get("Authorization")));
  });
}

/** Faz um pedido qualquer e devolve o token com que ele saiu. */
function requestWithToken(): Promise<unknown> {
  return wixApiRequest("/qualquer-recurso", { method: "GET" });
}

describe("lib/wix/client", () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  it("isMember() retorna false depois de clearSession()", () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    expect(isMember()).toBe(true);

    clearSession();

    expect(isMember()).toBe(false);
  });

  it("wixApiRequest() cai pra token de visitante (sem lançar) quando o refresh falha", async () => {
    // Sessão de membro já expirada.
    setSessionTokens({ accessToken: "expired-access", refreshToken: "expired-refresh", expiresAt: Date.now() - 1_000_000 });
    expect(isMember()).toBe(true);

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      expect(url).toBe(OAUTH_TOKEN_URL);

      const body = init?.body ? JSON.parse(init.body as string) : {};

      if (body.grantType === "refresh_token") {
        // Simula o refresh de token falhando (token de membro expirado/revogado).
        return new Response(JSON.stringify({ error: "invalid_grant" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      // grantType "anonymous" — fallback silencioso pra visitante.
      return new Response(
        JSON.stringify({
          access_token: "visitor-access-token",
          refresh_token: "visitor-refresh-token",
          expires_in: 3600,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    stubTokenEndpoint(fetchMock);

    const token = await requestWithToken();

    expect(token).toBe("visitor-access-token");
    expect(isMember()).toBe(false);
  });

  function expireMemberSession() {
    setSessionTokens({ accessToken: "expired-access", refreshToken: "expired-refresh", expiresAt: Date.now() - 1_000_000 });
  }

  function tokenResponse(accessToken: string) {
    return new Response(
      JSON.stringify({ access_token: accessToken, refresh_token: "next-refresh", expires_in: 3600 }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  }

  it("wixApiRequest() mantém o membro logado quando o refresh falha por rede", async () => {
    expireMemberSession();
    stubTokenEndpoint(vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));

    await expect(requestWithToken()).rejects.toThrow("Failed to fetch");
    expect(isMember()).toBe(true);
  });

  it("wixApiRequest() mantém o membro logado quando a Wix não responde no prazo", async () => {
    expireMemberSession();
    const timeout = new DOMException("The operation timed out.", "TimeoutError");
    stubTokenEndpoint(vi.fn(async () => {
      throw timeout;
    }));

    await expect(requestWithToken()).rejects.toBe(timeout);
    expect(isTransientWixFailure(timeout)).toBe(true);
    expect(isMember()).toBe(true);
  });

  it("todo pedido à Wix sai com prazo", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      return tokenResponse("visitor-access-token");
    });
    vi.stubGlobal("fetch", fetchMock);

    await requestWithToken();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [, init] of fetchMock.mock.calls) expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("não rebaixa a sessão quando outra aba já renovou o token recusado", async () => {
    expireMemberSession();
    const renewedElsewhere = {
      accessToken: "from-other-tab",
      refreshToken: "rotated-refresh",
      expiresAt: Date.now() + 3_600_000,
      role: "member",
    };
    stubTokenEndpoint(vi.fn(async () => {
      // A outra aba ganhou a corrida: girou o refresh token e guardou o novo.
      localStorage.setItem(`wix-visitor-token-${WIX_CLIENT_ID}`, JSON.stringify(renewedElsewhere));
      return new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 });
    }));

    await expect(requestWithToken()).resolves.toBe("from-other-tab");
    expect(isMember()).toBe(true);
  });

  it("wixApiRequest() mantém o membro logado quando o endpoint de token responde 5xx", async () => {
    expireMemberSession();
    stubTokenEndpoint(vi.fn(async () => new Response("oops", { status: 503 })));

    await expect(requestWithToken()).rejects.toThrow();
    expect(isMember()).toBe(true);
  });

  it("wixApiRequest() faz uma única renovação para chamadas concorrentes", async () => {
    expireMemberSession();
    const fetchMock = vi.fn(async () => tokenResponse("renewed-access"));
    stubTokenEndpoint(fetchMock);

    const tokens = await Promise.all([requestWithToken(), requestWithToken(), requestWithToken()]);

    expect(tokens).toEqual(["renewed-access", "renewed-access", "renewed-access"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(isMember()).toBe(true);
  });

  it("wixApiRequest() recomeça como visitante quando o refresh devolve algo que não é um token", async () => {
    expireMemberSession();
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(init?.body as string);
      return body.grantType === "refresh_token"
        ? new Response(JSON.stringify({ unexpected: true }), { status: 200 })
        : tokenResponse("visitor-access-token");
    });
    stubTokenEndpoint(fetchMock);

    await expect(requestWithToken()).resolves.toBe("visitor-access-token");
    expect(isMember()).toBe(false);
  });

  it("wixApiRequest() não leva o token para fora da API da Wix", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    // Sem a barra inicial, o que vem depois de "@" viraria o host do pedido.
    await expect(wixApiRequest("@evil.example/roubo")).rejects.toThrow("only calls paths of the Wix API");
    await expect(wixApiRequest(".evil.example/roubo")).rejects.toThrow("only calls paths of the Wix API");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe("requestRedirectUrl()", () => {
    function stubRedirectSession(fullUrl: unknown) {
      vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
        if (String(input) === OAUTH_TOKEN_URL) {
          return Response.json({ access_token: "visitor", refresh_token: "r", expires_in: 3600 });
        }
        return Response.json({ redirectSession: { fullUrl } });
      });
    }

    it("devolve a página da Wix para onde mandar o navegador", async () => {
      stubRedirectSession("https://www.exemplo.com.br/_api/oauth2/authorize?state=abc");

      expect(await requestRedirectUrl({ logout: {} })).toBe("https://www.exemplo.com.br/_api/oauth2/authorize?state=abc");
    });

    it.each(["javascript:alert(1)", "http://www.exemplo.com.br/pagar", "/caminho-relativo", "", undefined])(
      "recusa um destino que não é uma página https: %s",
      async (fullUrl) => {
        stubRedirectSession(fullUrl);

        await expect(requestRedirectUrl({ logout: {} })).rejects.toThrow();
      },
    );
  });

  describe("onSessionChangedElsewhere()", () => {
    const TOKEN_STORAGE_KEY = `wix-visitor-token-${WIX_CLIENT_ID}`;
    const memberToken = { accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 };

    /** O que o navegador faz nesta aba quando outra mexe no storage. */
    function changeInAnotherTab(key: string | null, change: () => void) {
      change();
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }

    it("deixa de tratar como membro quando outra aba sai", () => {
      setSessionTokens(memberToken);
      const onChange = vi.fn();
      const stop = onSessionChangedElsewhere(onChange);

      changeInAnotherTab(TOKEN_STORAGE_KEY, () => localStorage.removeItem(TOKEN_STORAGE_KEY));

      expect(onChange).toHaveBeenCalledOnce();
      expect(isMember()).toBe(false);
      stop();
    });

    it("passa a usar o token que outra aba gravou ao entrar", async () => {
      stubTokenEndpoint(async () => new Response(null, { status: 500 }));
      // Esta aba já tem um token em memória: sem descartá-lo, continuaria nele.
      setSessionTokens({ ...memberToken, accessToken: "from-this-tab" });
      expect(await requestWithToken()).toBe("from-this-tab");
      const stop = onSessionChangedElsewhere(() => {});

      changeInAnotherTab(TOKEN_STORAGE_KEY, () =>
        localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ ...memberToken, accessToken: "from-other-tab", role: "member" })),
      );

      expect(isMember()).toBe(true);
      expect(await requestWithToken()).toBe("from-other-tab");
      stop();
    });

    it("ignora mudanças de outras chaves e para de escutar quando cancelado", () => {
      setSessionTokens(memberToken);
      const onChange = vi.fn();
      const stop = onSessionChangedElsewhere(onChange);

      changeInAnotherTab("hocus-pocus:cart", () => {});
      expect(onChange).not.toHaveBeenCalled();

      stop();
      changeInAnotherTab(TOKEN_STORAGE_KEY, () => localStorage.removeItem(TOKEN_STORAGE_KEY));
      expect(onChange).not.toHaveBeenCalled();
      // Sem ninguém escutando, a cópia em memória continua valendo.
      expect(isMember()).toBe(true);
    });
  });

  describe("getMemberAccessToken()", () => {
    it("devolve o token do membro logado, renovando se preciso", async () => {
      expireMemberSession();
      stubTokenEndpoint(vi.fn(async () => tokenResponse("renewed-access")));

      await expect(getMemberAccessToken()).resolves.toBe("renewed-access");
    });

    it("devolve null para visitante, sem pedir token", async () => {
      const fetchMock = vi.fn(async () => tokenResponse("visitor-access-token"));
      stubTokenEndpoint(fetchMock);

      await expect(getMemberAccessToken()).resolves.toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("devolve null quando a renovação rebaixa a sessão a visitante", async () => {
      expireMemberSession();
      stubTokenEndpoint(
        vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) =>
          JSON.parse(init?.body as string).grantType === "refresh_token"
            ? new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 })
            : tokenResponse("visitor-access-token"),
        ),
      );

      await expect(getMemberAccessToken()).resolves.toBeNull();
      expect(isMember()).toBe(false);
    });
  });
});
