import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, setSessionTokens, WixApiError } from "./client";
import { mapAuthError, MemberAuthError, register, sendPasswordResetEmail } from "./members-auth";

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
    const original = new MemberAuthError("timeout", "Login timed out.");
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
