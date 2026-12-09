import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ navigateAway: vi.fn((url: string) => new Promise<never>(() => void url)) }));
vi.mock("../navigate-away", () => navigation);

import { clearSession, isMember, setSessionTokens, WixApiError } from "./client";
import {
  finishLoginAtWix,
  login,
  mapAuthError,
  MemberAuthError,
  register,
  sendPasswordResetEmail,
} from "./members-auth";

describe("mapAuthError", () => {
  it("maps a 409 conflict to emailAlreadyExists", () => {
    const err = mapAuthError(new WixApiError(409, ""));
    expect(err).toBeInstanceOf(MemberAuthError);
    expect((err as MemberAuthError).code).toBe("emailAlreadyExists");
  });

  it("maps applicationError code -19995 to emailAlreadyExists", () => {
    const err = mapAuthError(new WixApiError(400, { details: { applicationError: { code: "-19995" } } }));
    expect((err as MemberAuthError).code).toBe("emailAlreadyExists");
  });

  it("maps a 401 to invalidCredentials", () => {
    const err = mapAuthError(new WixApiError(401, ""));
    expect((err as MemberAuthError).code).toBe("invalidCredentials");
  });

  it("maps a 404 to invalidCredentials", () => {
    const err = mapAuthError(new WixApiError(404, ""));
    expect((err as MemberAuthError).code).toBe("invalidCredentials");
  });

  it("maps applicationError code -19976 (wrong password) to invalidCredentials", () => {
    const err = mapAuthError(new WixApiError(400, { details: { applicationError: { code: "-19976" } } }));
    expect((err as MemberAuthError).code).toBe("invalidCredentials");
  });

  it.each([
    ["-19971", "token ausente"],
    ["-19970", "token inválido"],
  ])("maps applicationError code %s (reCAPTCHA: %s) to captchaRejected", (code) => {
    const err = mapAuthError(new WixApiError(403, { details: { applicationError: { code } } }));
    expect((err as MemberAuthError).code).toBe("captchaRejected");
  });

  it("passes through an existing MemberAuthError unchanged", () => {
    const original = new MemberAuthError("loginInterrupted", "No pending login in this tab.");
    expect(mapAuthError(original)).toBe(original);
  });

  it("bubbles an unmapped error as-is (fail loudly)", () => {
    const original = new Error("network down");
    expect(mapAuthError(original)).toBe(original);
  });

  it("logs the real code for an unmapped Wix applicationError (e.g. SITE_NOT_PUBLISHED_EXCEPTION) but still bubbles it as-is", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const original = new WixApiError(400, {
      message: "site is not published",
      details: { applicationError: { code: "SITE_NOT_PUBLISHED_EXCEPTION" } },
    });
    expect(mapAuthError(original)).toBe(original);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("status 400"), "SITE_NOT_PUBLISHED_EXCEPTION");
    spy.mockRestore();
  });
});

describe("register", () => {
  beforeEach(() => {
    setSessionTokens({ accessToken: "token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  const signUp = () =>
    register({
      email: "ana@exemplo.com",
      password: "senha-secreta",
      captchaToken: "token-do-captcha",
      profile: { nickname: "Ana" },
      returnTo: "/perfil",
    });

  // Sem `captchaTokens` a Wix recusa todo cadastro (403, -19971).
  it("manda o token do reCAPTCHA visível no formato da Wix", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      void url;
      void init;
      return Response.json({ state: "REQUIRE_OWNER_APPROVAL" });
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(signUp()).resolves.toEqual({ state: "REQUIRE_OWNER_APPROVAL" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://www.wixapis.com/_api/iam/authentication/v2/register");
    expect(JSON.parse(String(init?.body))).toEqual({
      loginId: { email: "ana@exemplo.com" },
      password: "senha-secreta",
      captchaTokens: [{ Recaptcha: "token-do-captcha" }],
      profile: { nickname: "Ana" },
    });
  });

  it("dá nome à recusa do reCAPTCHA", async () => {
    vi.stubGlobal("fetch", vi.fn(async () =>
      Response.json(
        { message: "Didn't receive Captcha token", details: { applicationError: { code: "-19971" } } },
        { status: 403 },
      ),
    ));
    await expect(signUp()).rejects.toMatchObject({ code: "captchaRejected" });
  });
});

const ORIGIN = window.location.origin;
const RETURN_URI = `${ORIGIN}/login/retorno`;
const PENDING_KEY = "wix-pending-login-83747f22-4b42-446b-9597-2afb8249c84b";
const AUTHORIZE_URL = "https://www.hocuspocuseditora.com.br/_api/oauth2/authorize?x=1";

type FetchCall = [string, RequestInit | undefined];

/** Responde cada chamada da Wix pelo caminho da URL. */
function stubWix(routes: Record<string, () => Response>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    void init;
    const path = new URL(url).pathname;
    const route = Object.entries(routes).find(([suffix]) => path.endsWith(suffix));
    if (!route) throw new Error(`sem resposta para ${path}`);
    return route[1]();
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function bodyOf(fetchMock: ReturnType<typeof stubWix>, suffix: string): unknown {
  const call = (fetchMock.mock.calls as FetchCall[]).find(([url]) => new URL(url).pathname.endsWith(suffix));
  return call ? JSON.parse(String(call[1]?.body)) : undefined;
}

describe("login aceito pela Wix", () => {
  beforeEach(() => {
    setSessionTokens({ accessToken: "token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    navigation.navigateAway.mockClear();
  });

  afterEach(() => {
    clearSession();
    window.sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("leva a página inteira à Wix, com a volta em /login/retorno, e guarda o que confere na volta", async () => {
    const fetchMock = stubWix({
      "/authentication/v2/login": () => Response.json({ state: "SUCCESS", sessionToken: "sessao-1" }),
      "/redirect-session": () => Response.json({ redirectSession: { fullUrl: AUTHORIZE_URL } }),
    });

    void login({ email: "ana@exemplo.com", password: "senha-secreta", returnTo: "/checkout" });
    await vi.waitFor(() => expect(navigation.navigateAway).toHaveBeenCalledWith(AUTHORIZE_URL));

    const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) ?? "null");
    expect(pending).toMatchObject({ returnTo: "/checkout" });
    // Nenhum token antigo fica para ser renovado por cima dos novos na volta.
    expect(isMember()).toBe(false);
    expect(bodyOf(fetchMock, "/redirect-session")).toEqual({
      auth: {
        authRequest: {
          clientId: "83747f22-4b42-446b-9597-2afb8249c84b",
          codeChallenge: expect.any(String),
          codeChallengeMethod: "S256",
          responseMode: "query",
          responseType: "code",
          scope: "offline_access",
          redirectUri: RETURN_URI,
          sessionToken: "sessao-1",
          state: pending.state,
        },
      },
      callbacks: { postFlowUrl: `${ORIGIN}/login` },
    });
  });

  it("sorteia o verifier e o state sem favorecer nenhum caractere", async () => {
    stubWix({
      "/authentication/v2/login": () => Response.json({ state: "SUCCESS", sessionToken: "sessao-1" }),
      "/redirect-session": () => Response.json({ redirectSession: { fullUrl: AUTHORIZE_URL } }),
    });
    // 255 fica na sobra de 256 dividido pelo alfabeto de 66 caracteres: usado
    // direto, cairia sempre no mesmo caractere. Tem que ser descartado.
    const getRandomValues = vi.spyOn(crypto, "getRandomValues").mockImplementationOnce((array) => {
      if (array instanceof Uint8Array) array.fill(255);
      return array;
    });

    void login({ email: "ana@exemplo.com", password: "senha-secreta", returnTo: "/perfil" });
    await vi.waitFor(() => expect(navigation.navigateAway).toHaveBeenCalled());

    const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) ?? "null");
    expect(pending.codeVerifier).toMatch(/^[A-Za-z0-9\-._~]{43}$/);
    expect(pending.state).toMatch(/^[A-Za-z0-9\-._~]{24}$/);
    expect(new Set(pending.codeVerifier).size).toBeGreaterThan(1);
    // O sorteio descartado, mais ao menos um para o verifier e um para o state.
    expect(getRandomValues.mock.calls.length).toBeGreaterThanOrEqual(3);
    getRandomValues.mockRestore();
  });
});

describe("login aceito, mas a ida à Wix falha", () => {
  afterEach(() => {
    clearSession();
    window.sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("avisa que a entrada não foi concluída, sem parecer senha errada", async () => {
    setSessionTokens({ accessToken: "token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    navigation.navigateAway.mockClear();
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubWix({
      "/authentication/v2/login": () => Response.json({ state: "SUCCESS", sessionToken: "sessao-1" }),
      "/redirect-session": () => new Response("indisponível", { status: 503 }),
    });

    await expect(
      login({ email: "ana@exemplo.com", password: "senha-secreta", returnTo: "/perfil" }),
    ).rejects.toMatchObject({ code: "handoffFailed" });
    expect(navigation.navigateAway).not.toHaveBeenCalled();
  });
});

describe("login aceito num navegador que não guarda nada", () => {
  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("avisa em vez de mandar a pessoa à Wix sem como fechar o login na volta", async () => {
    setSessionTokens({ accessToken: "token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    navigation.navigateAway.mockClear();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("bloqueado", "SecurityError");
    });
    stubWix({
      "/authentication/v2/login": () => Response.json({ state: "SUCCESS", sessionToken: "sessao-1" }),
    });

    await expect(
      login({ email: "ana@exemplo.com", password: "senha-secreta", returnTo: "/perfil" }),
    ).rejects.toMatchObject({ code: "loginInterrupted" });
    expect(navigation.navigateAway).not.toHaveBeenCalled();
  });
});

describe("finishLoginAtWix", () => {
  const PENDING = { state: "estado-1", codeVerifier: "verificador-1", returnTo: "/checkout" };

  beforeEach(() => {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(PENDING));
  });

  afterEach(() => {
    clearSession();
    window.sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("troca o código por tokens de membro e devolve o destino", async () => {
    const fetchMock = stubWix({
      "/oauth2/token": () =>
        Response.json({ access_token: "membro", refresh_token: "renova", expires_in: 3600 }),
    });

    await expect(finishLoginAtWix({ code: "codigo-1", state: "estado-1" })).resolves.toBe("/checkout");
    expect(isMember()).toBe(true);
    expect(bodyOf(fetchMock, "/oauth2/token")).toEqual({
      clientId: "83747f22-4b42-446b-9597-2afb8249c84b",
      grantType: "authorization_code",
      code: "codigo-1",
      codeVerifier: "verificador-1",
      redirectUri: RETURN_URI,
    });
  });

  it("recusa volta de outro login (state diferente) sem trocar nada", async () => {
    const fetchMock = stubWix({});
    await expect(finishLoginAtWix({ code: "codigo-1", state: "estado-forjado" })).rejects.toMatchObject({
      code: "loginInterrupted",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(isMember()).toBe(false);
  });

  it("repassa o erro que a Wix mandou na volta", async () => {
    await expect(
      finishLoginAtWix({ state: "estado-1", error: "access_denied", errorDescription: "recusado" }),
    ).rejects.toMatchObject({ code: "authorizationFailed" });
  });

  it("vale uma vez só: recarregar a página de volta não tenta de novo", async () => {
    stubWix({
      "/oauth2/token": () =>
        Response.json({ access_token: "membro", refresh_token: "renova", expires_in: 3600 }),
    });
    await finishLoginAtWix({ code: "codigo-1", state: "estado-1" });
    await expect(finishLoginAtWix({ code: "codigo-1", state: "estado-1" })).rejects.toMatchObject({
      code: "loginInterrupted",
    });
  });
});

describe("sendPasswordResetEmail", () => {
  const REDIRECT = "https://example.com/atualizar-senha";
  const send = () => sendPasswordResetEmail("ana@exemplo.com", REDIRECT);

  beforeEach(() => {
    setSessionTokens({ accessToken: "token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Repassar a recusa revelaria se o e-mail tem cadastro.
  it.each([400, 404, 409])("trata a recusa %i como pedido aceito", async (status) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status })));
    await expect(send()).resolves.toBeUndefined();
  });

  it.each([429, 503])("propaga a falha transitória %i", async (status) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status })));
    await expect(send()).rejects.toBeInstanceOf(WixApiError);
  });

  it("propaga falha de rede", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));
    await expect(send()).rejects.toThrow("Failed to fetch");
  });
});
