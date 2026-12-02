// lib/wix/members-auth.ts
// Porta (lógica) de wix-vibe-headless/references/members/app/rest/wix-members-auth.js.
// ⚠️ Os shapes de OAuth/PKCE são exatos: o corpo da Redirect Session em
// `createRedirectSession` e o da troca do código (`exchangeCode`, variante
// `authorization_code` de `mintToken` em `client.ts`). "Simplificar"
// qualquer um deles faz a Wix responder 400.
import { z } from "zod";

import {
  clearSession,
  isTransientWixFailure,
  mintToken,
  requestRedirectUrl,
  setSessionTokens,
  wixApiRequest,
  WixApiError,
  type MintedToken,
} from "./client";
import { WIX_CLIENT_ID } from "./config";

const AUTH_BASE = "/_api/iam/authentication/v2";
const VERIFY_URL = "/_api/iam/verification/v1/auth/verify";
const RECOVERY_URL = "/_api/iam/recovery/v1/send-email";
const CURRENT_MEMBER_PATH = "/members/v1/members/my";

/** Quanto esperar a página de autorização responder pelo iframe escondido. */
const AUTHORIZATION_TIMEOUT_MS = 120_000;

/** Perfil parcial de um membro Wix — só os campos que o site lê. Tudo
 * `nullish` e `loose` de propósito: o shape não foi confirmado contra a doc
 * completa da Members API, e um campo `null` ou a mais não pode fazer um
 * membro logado virar "ninguém logado". */
const memberSchema = z.looseObject({
  id: z.string().nullish(),
  loginEmail: z.string().nullish(),
  profile: z
    .looseObject({
      nickname: z.string().nullish(),
      firstName: z.string().nullish(),
      lastName: z.string().nullish(),
    })
    .nullish(),
  contact: z
    .looseObject({ firstName: z.string().nullish(), lastName: z.string().nullish() })
    .nullish(),
});
export type WixMember = z.infer<typeof memberSchema>;

const memberResponseSchema = z.object({ member: memberSchema.nullish() });

/** Resposta de login/cadastro/verificação. Só `SUCCESS` traz o `sessionToken`
 * que vira sessão; só `REQUIRE_EMAIL_VERIFICATION` traz o `stateToken` que o
 * passo de verificação devolve à Wix. */
const authStateResponseSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("SUCCESS"), sessionToken: z.string() }),
  z.object({ state: z.literal("REQUIRE_EMAIL_VERIFICATION"), stateToken: z.string() }),
  z.object({ state: z.literal("REQUIRE_OWNER_APPROVAL") }),
]);

/** `SUCCESS`: a sessão de membro já está gravada neste cliente — quem quiser
 * o perfil pergunta ao `MemberProvider` (`refresh`). */
export type AuthResult =
  | { state: "SUCCESS" }
  | { state: "REQUIRE_EMAIL_VERIFICATION"; stateToken: string }
  | { state: "REQUIRE_OWNER_APPROVAL" };

/** Falhas do fluxo de login com nome próprio: as recusas que `mapAuthError`
 * reconhece e as do passo de autorização pelo iframe. */
export type MemberAuthErrorCode =
  | "emailAlreadyExists"
  | "invalidCredentials"
  | "captchaRejected"
  | "authorizationFailed"
  | "missingCode"
  | "timeout";

export class MemberAuthError extends Error {
  constructor(
    readonly code: MemberAuthErrorCode,
    message?: string,
  ) {
    super(message || code);
    this.name = "MemberAuthError";
  }
}

// ─────────────────────────── credencial direta ───────────────────────────

type Registration = {
  email: string;
  password: string;
  /** Resposta da caixa "Não sou um robô", de uso único. O painel da Wix exige
   * reCAPTCHA na inscrição ("Sempre"): sem o token ela recusa todo cadastro. */
  captchaToken: string;
  profile?: Record<string, unknown>;
};

export async function register({
  email,
  password,
  captchaToken,
  profile,
}: Registration): Promise<AuthResult> {
  return runCredentialFlow(`${AUTH_BASE}/register`, {
    loginId: { email },
    password,
    captchaTokens: [{ Recaptcha: captchaToken }],
    ...(profile ? { profile } : {}),
  });
}

export async function login(email: string, password: string): Promise<AuthResult> {
  return runCredentialFlow(`${AUTH_BASE}/login`, { loginId: { email }, password });
}

export async function verifyEmail(code: string, stateToken: string): Promise<AuthResult> {
  return runCredentialFlow(VERIFY_URL, { code, stateToken });
}

/**
 * Pede à Wix o e-mail de troca de senha. A Wix hospeda a página de troca e
 * devolve o membro pra `redirectUri`, que PRECISA estar na allow-list.
 *
 * Uma recusa da Wix (4xx) pode variar conforme a conta existir ou não —
 * repassá-la revelaria a quem digitou se o e-mail tem cadastro. Por isso só
 * sobe o que não depende do e-mail: falha transitória (rede, limite de
 * requisições, instabilidade da Wix) ou erro fora da resposta da Wix. O resto
 * fica no console e, para quem pediu, vale como pedido aceito.
 */
export async function sendPasswordResetEmail(email: string, redirectUri: string): Promise<void> {
  try {
    await wixApiRequest(RECOVERY_URL, {
      body: { email, redirect: { url: redirectUri, clientId: WIX_CLIENT_ID } },
    });
  } catch (error) {
    if (!(error instanceof WixApiError) || isTransientWixFailure(error)) throw error;
    // Registrado pra debug (allow-list de redirect, por exemplo) sem chegar a quem pediu.
    console.error(error);
  }
}

async function runCredentialFlow(path: string, body: unknown): Promise<AuthResult> {
  let res: unknown;
  try {
    res = await wixApiRequest(path, { body });
  } catch (e) {
    throw mapAuthError(e);
  }
  const response = authStateResponseSchema.parse(res);
  if (response.state !== "SUCCESS") return response;
  await completeDirectLogin(response.sessionToken);
  return { state: "SUCCESS" };
}

/** Troca o `sessionToken` do login direto por tokens de membro — OAuth com
 * PKCE, autorizado num iframe escondido — e grava a sessão. */
async function completeDirectLogin(sessionToken: string): Promise<void> {
  const pkce = await generatePkce();
  const authorizationUrl = await createRedirectSession(sessionToken, pkce);
  const code = await authorizeViaHiddenIframe(authorizationUrl, pkce.state);
  setSessionTokens(await exchangeCode(code, pkce.codeVerifier));
}

// ─────────────────────────── sessão ───────────────────────────

/** Status com que a Wix responde quando o token atual não é de um membro
 * utilizável — tratados como "ninguém logado". O 402 (site sem plano ativo)
 * entra aqui porque sem plano não há área de membros. */
const NO_MEMBER_STATUSES = [401, 402, 403, 404];

export async function getCurrentMember(): Promise<WixMember | null> {
  try {
    const res = await wixApiRequest(CURRENT_MEMBER_PATH, { method: "GET", query: { fieldSet: "FULL" } });
    return memberResponseSchema.parse(res).member ?? null;
  } catch (e) {
    if (e instanceof WixApiError && NO_MEMBER_STATUSES.includes(e.status)) return null;
    throw e;
  }
}

/** Encerra a sessão na Wix e manda o navegador para a página de logout dela,
 * que volta para `returnTo`. A sessão local acaba mesmo se a Wix falhar. */
export async function logout(returnTo?: string): Promise<void> {
  const postFlowUrl = returnTo || window.location.origin;
  const logoutUrl = await requestRedirectUrl({
    logout: { clientId: WIX_CLIENT_ID },
    callbacks: { postFlowUrl },
  }).finally(clearSession);
  window.location.href = logoutUrl;
}

// ─────────────────────────── internals ───────────────────────────

type Pkce = { codeVerifier: string; codeChallenge: string; state: string };

/**
 * URL da página de autorização da Wix para o login direto.
 *
 * ⚠️ Shape exato da Wix — não simplificar. Precisa do wrapper
 * `auth.authRequest`, dos campos PKCE FLAT (`codeChallenge`/
 * `codeChallengeMethod`, sem objeto `pkce` aninhado — o `codeVerifier` NÃO
 * vai aqui, só na troca do código) e de `responseType`/`scope` presentes.
 * Espalhar o input direto no body vira 400. `responseMode: "web_message"`: a
 * resposta volta por `postMessage` ao iframe escondido.
 */
function createRedirectSession(sessionToken: string, pkce: Pkce): Promise<string> {
  return requestRedirectUrl({
    auth: {
      authRequest: {
        clientId: WIX_CLIENT_ID,
        codeChallenge: pkce.codeChallenge,
        codeChallengeMethod: "S256",
        responseMode: "web_message",
        responseType: "code",
        scope: "offline_access",
        state: pkce.state,
        sessionToken,
      },
    },
  });
}

/** O que a página de autorização posta de volta para a janela. */
const authorizationMessageSchema = z.object({
  state: z.string(),
  code: z.string().min(1).optional(),
  error: z.string().min(1).optional(),
  error_description: z.string().optional(),
});

/** Abre a página de autorização num iframe escondido e devolve o código de
 * autorização que ela posta de volta. */
function authorizeViaHiddenIframe(authorizationUrl: string, expectedState: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(timer);
      iframe.remove();
    };
    // Qualquer janela pode postar mensagens aqui (extensões, o próprio app):
    // só a que traz o `state` deste pedido é a resposta da Wix.
    const handleMessage = (event: MessageEvent<unknown>) => {
      const message = authorizationMessageSchema.safeParse(event.data);
      if (!message.success || message.data.state !== expectedState) return;
      cleanup();
      const { code, error, error_description: description } = message.data;
      if (error) {
        reject(new MemberAuthError("authorizationFailed", description ? `${error}: ${description}` : error));
      } else if (code) {
        resolve(code);
      } else {
        reject(new MemberAuthError("missingCode", "No authorization code returned."));
      }
    };
    window.addEventListener("message", handleMessage);
    const timer = setTimeout(() => {
      cleanup();
      reject(
        new MemberAuthError(
          "timeout",
          `Login timed out. Most likely this app's origin (${window.location.origin}) ` +
            `is not an allowed authorization redirect URI on the Wix OAuth app; register it in the site's Headless Settings.`,
        ),
      );
    }, AUTHORIZATION_TIMEOUT_MS);
    iframe.src = authorizationUrl;
    document.body.appendChild(iframe);
  });
}

/** ⚠️ Corpo exato da Wix para a troca do código (ver `MintBody` em
 * `client.ts`). Falha — inclusive a recusa do código — sobe como
 * `WixApiError`, antes de qualquer sessão ser gravada. */
function exchangeCode(code: string, codeVerifier: string): Promise<MintedToken> {
  return mintToken({ clientId: WIX_CLIENT_ID, grantType: "authorization_code", code, codeVerifier });
}

const authErrorBodySchema = z.object({
  message: z.string().optional(),
  details: z.object({ applicationError: z.object({ code: z.string().optional() }).optional() }).optional(),
});

/** Exportado (era privada no original) só pra dar pra testar isoladamente — as
 * condições de mapeamento são as mesmas do original. */
export function mapAuthError(e: unknown): unknown {
  if (!(e instanceof WixApiError)) return e;
  const { status } = e;
  const body = authErrorBodySchema.safeParse(e.body).data;
  const code = body?.details?.applicationError?.code;
  if (code === "-19995" || status === 409) {
    return new MemberAuthError("emailAlreadyExists", "An account with this email already exists; try logging in instead.");
  }
  if (code === "-19999" || code === "-19976" || status === 404 || status === 401) {
    return new MemberAuthError("invalidCredentials", "Incorrect email or password.");
  }
  // -19971: faltou o token do reCAPTCHA; -19970: token inválido, vencido ou já usado.
  if (code === "-19971" || code === "-19970") {
    return new MemberAuthError("captchaRejected", "Missing or invalid reCAPTCHA token.");
  }
  // Erro do Wix não coberto pelos mapeamentos acima (ex.: SITE_NOT_PUBLISHED_EXCEPTION
  // quando o site está em rascunho) — sem isso, o único rastro fica escondido dentro
  // da string de `Error.message` montada em WixApiError. Loga o código/mensagem
  // reais separadamente, sem alterar o valor retornado.
  if (code || body?.message) {
    console.error(`[wix-auth] erro não mapeado do Wix (status ${status}):`, code ?? body?.message);
  }
  return e;
}

// ── PKCE (RFC 7636, S256) — Web Crypto do browser, sem dependência ──
async function generatePkce(): Promise<Pkce> {
  const codeVerifier = randomUnreserved(43);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(codeVerifier));
  return { codeVerifier, codeChallenge: base64Url(new Uint8Array(digest)), state: randomUnreserved(24) };
}

function randomUnreserved(length: number): string {
  const mask = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) out += mask[bytes[i] % mask.length];
  return out;
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
