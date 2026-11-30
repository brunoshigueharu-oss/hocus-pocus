import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, setSessionTokens, WixApiError } from "./client";
import { mapAuthError, MemberAuthError, sendPasswordResetEmail } from "./members-auth";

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
