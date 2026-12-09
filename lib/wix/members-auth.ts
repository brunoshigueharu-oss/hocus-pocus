// lib/wix/members-auth.ts
// Porta (lógica) de wix-vibe-headless/references/members/app/rest/wix-members-auth.js,
// com o fim do login trocado pelo redirecionamento de página inteira da Wix.
// ⚠️ Os shapes de OAuth/PKCE são exatos: o corpo da Redirect Session em
// `continueLoginAtWix` e o da troca do código (`finishLoginAtWix`, variante
// `authorization_code` de `mintToken` em `client.ts`). "Simplificar"
// qualquer um deles faz a Wix responder 400.
import { z } from "zod";

import { navigateAway } from "../navigate-away";
import {
  clearSession,
  isTransientWixFailure,
  mintToken,
  requestRedirectUrl,
  setSessionTokens,
  wixApiRequest,
  WixApiError,
} from "./client";
import { WIX_CLIENT_ID, WIX_CURRENT_MEMBER_PATH } from "./config";

const AUTH_BASE = "/_api/iam/authentication/v2";
const VERIFY_URL = "/_api/iam/verification/v1/auth/verify";
const RECOVERY_URL = "/_api/iam/recovery/v1/send-email";

/**
 * Onde a Wix devolve a pessoa depois de autorizar o login. Tem que estar,
 * exatamente assim e para cada endereço do site, nos "URIs de redirecionamento
 * de autorização" do cliente headless (Configurações headless, no painel da
 * Wix). Fora da lista, a Wix recusa a volta.
 */
export const LOGIN_RETURN_PATH = "/login/retorno";

/** O que o login guarda antes de sair para a Wix, para conferir na volta. */
const PENDING_LOGIN_KEY = `wix-pending-login-${WIX_CLIENT_ID}`;

const pendingLoginSchema = z.object({
  state: z.string().min(1),
  codeVerifier: z.string().min(1),
  returnTo: z.string(),
});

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

/** O que ainda depende da pessoa. Quando a Wix aceita a entrada, a página sai
 * para a Wix e volta em `LOGIN_RETURN_PATH`: quem chamou não recebe resposta. */
export type AuthResult =
  | { state: "REQUIRE_EMAIL_VERIFICATION"; stateToken: string }
  | { state: "REQUIRE_OWNER_APPROVAL" };

/** Falhas do fluxo de login com nome próprio: as recusas que `mapAuthError`
 * reconhece e as da volta da Wix. */
export type MemberAuthErrorCode =
  | "emailAlreadyExists"
  | "invalidCredentials"
  | "captchaRejected"
  | "authorizationFailed"
  | "loginInterrupted"
  /** A Wix aceitou a entrada (senha, cadastro ou código), mas a página não
   * conseguiu sair para ela: a sessão não foi aberta. */
  | "handoffFailed";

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
  /** O "Nome" do cadastro: a Wix guarda como apelido do perfil. */
  profile?: { nickname: string };
  /** Caminho do site para onde levar a pessoa depois de entrar. */
  returnTo: string;
};

export async function register({
  email,
  password,
  captchaToken,
  profile,
  returnTo,
}: Registration): Promise<AuthResult> {
  return runCredentialFlow(
    `${AUTH_BASE}/register`,
    {
      loginId: { email },
      password,
      captchaTokens: [{ Recaptcha: captchaToken }],
      ...(profile ? { profile } : {}),
    },
    returnTo,
  );
}

type Credentials = {
  email: string;
  password: string;
  /** Caminho do site para onde levar a pessoa depois de entrar. */
  returnTo: string;
};

export async function login({ email, password, returnTo }: Credentials): Promise<AuthResult> {
  return runCredentialFlow(`${AUTH_BASE}/login`, { loginId: { email }, password }, returnTo);
}

export async function verifyEmail(code: string, stateToken: string, returnTo: string): Promise<AuthResult> {
  return runCredentialFlow(VERIFY_URL, { code, stateToken }, returnTo);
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

async function runCredentialFlow(path: string, body: unknown, returnTo: string): Promise<AuthResult> {
  let res: unknown;
  try {
    res = await wixApiRequest(path, { body });
  } catch (e) {
    throw mapAuthError(e);
  }
  const response = authStateResponseSchema.parse(res);
  if (response.state !== "SUCCESS") return response;
  try {
    return await continueLoginAtWix(response.sessionToken, returnTo);
  } catch (e) {
    // Daqui em diante o pedido já foi aceito: uma falha (rede, Wix fora do
    // ar) não pode chegar ao formulário parecendo senha ou código errado.
    if (e instanceof MemberAuthError) throw e;
    console.error(e);
    throw new MemberAuthError("handoffFailed", "Wix accepted the sign-in, but the redirect to it failed.");
  }
}

// ─────────────────────────── ida e volta pela Wix ───────────────────────────

/**
 * Troca o `sessionToken` do login direto por tokens de membro levando a página
 * inteira à Wix, que volta em `LOGIN_RETURN_PATH` com o código (OAuth com
 * PKCE). O iframe escondido que fazia isso trava em navegador que bloqueia
 * cookie de terceiros (Safari, quase todo celular e Chrome com o bloqueio
 * ligado); a Wix recomenda este caminho para todos os navegadores:
 * https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/build-a-custom-login-page-js-sdk
 *
 * Não resolve: a página sai daqui.
 *
 * ⚠️ Shape exato da Wix — não simplificar. Precisa do wrapper
 * `auth.authRequest`, dos campos PKCE FLAT (`codeChallenge`/
 * `codeChallengeMethod`, sem objeto `pkce` aninhado — o `codeVerifier` NÃO
 * vai aqui, só na troca do código) e de `responseType`/`scope` presentes.
 */
async function continueLoginAtWix(sessionToken: string, returnTo: string): Promise<never> {
  const pkce = await generatePkce();
  const { origin } = window.location;
  savePendingLogin({ state: pkce.state, codeVerifier: pkce.codeVerifier, returnTo });
  const authorizationUrl = await requestRedirectUrl({
    auth: {
      authRequest: {
        clientId: WIX_CLIENT_ID,
        codeChallenge: pkce.codeChallenge,
        codeChallengeMethod: "S256",
        responseMode: "query",
        responseType: "code",
        scope: "offline_access",
        redirectUri: `${origin}${LOGIN_RETURN_PATH}`,
        sessionToken,
        state: pkce.state,
      },
    },
    // Se a pessoa desistir no meio, a Wix a devolve ao login.
    callbacks: { postFlowUrl: `${origin}/login` },
  });
  // Na volta, nenhum token antigo deste navegador pode ser renovado por cima
  // dos novos (o `MemberProvider` checa a sessão enquanto a troca acontece).
  clearSession();
  return navigateAway(authorizationUrl);
}

/** O que a Wix manda de volta em `LOGIN_RETURN_PATH` (query string). */
export type LoginReturnParams = {
  code?: string;
  state?: string;
  error?: string;
  errorDescription?: string;
};

/**
 * Fecha o login na volta da Wix: confere o `state` guardado na ida, troca o
 * código por tokens de membro e grava a sessão. Devolve o caminho para onde a
 * pessoa ia — quem chama ainda valida com `getSafeRedirect`.
 *
 * O que foi guardado na ida é apagado já na primeira leitura: o código vale
 * uma vez só, e recarregar a página de volta não deve tentar de novo.
 */
export async function finishLoginAtWix({
  code,
  state,
  error,
  errorDescription,
}: LoginReturnParams): Promise<string> {
  const pending = takePendingLogin();
  if (!pending) {
    throw new MemberAuthError("loginInterrupted", "No pending login in this tab.");
  }
  if (error) {
    throw new MemberAuthError("authorizationFailed", errorDescription ? `${error}: ${errorDescription}` : error);
  }
  // `state` diferente: a volta não é deste login (CSRF) — não troca nada.
  if (!state || state !== pending.state || !code) {
    throw new MemberAuthError("loginInterrupted", "Login return does not match the pending login.");
  }
  // ⚠️ Corpo exato da Wix para a troca do código (ver `MintBody` em
  // `client.ts`): no redirecionamento de página inteira o `redirectUri` vai
  // junto, igual ao do pedido, senão a Wix responde `invalid_request`.
  setSessionTokens(
    await mintToken({
      clientId: WIX_CLIENT_ID,
      grantType: "authorization_code",
      code,
      codeVerifier: pending.codeVerifier,
      redirectUri: `${window.location.origin}${LOGIN_RETURN_PATH}`,
    }),
  );
  return pending.returnTo;
}

// `sessionStorage`: a volta acontece nesta mesma aba, e o guardado não deve
// sobreviver a ela. Sem ele não há como fechar o login na volta: melhor parar
// aqui, com um aviso, do que mandar a pessoa à Wix à toa.
function savePendingLogin(pending: z.infer<typeof pendingLoginSchema>) {
  try {
    window.sessionStorage.setItem(PENDING_LOGIN_KEY, JSON.stringify(pending));
  } catch {
    throw new MemberAuthError("loginInterrupted", "Browser storage is unavailable.");
  }
}

function takePendingLogin(): z.infer<typeof pendingLoginSchema> | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_LOGIN_KEY);
    window.sessionStorage.removeItem(PENDING_LOGIN_KEY);
    return raw ? (pendingLoginSchema.safeParse(JSON.parse(raw)).data ?? null) : null;
  } catch {
    // storage desabilitado ou JSON corrompido: não há login pendente
    return null;
  }
}

// ─────────────────────────── sessão ───────────────────────────

/** Status com que a Wix responde quando o token atual não é de um membro
 * utilizável — tratados como "ninguém logado". O 402 (site sem plano ativo)
 * entra aqui porque sem plano não há área de membros. */
const NO_MEMBER_STATUSES = [401, 402, 403, 404];

export async function getCurrentMember(): Promise<WixMember | null> {
  try {
    const res = await wixApiRequest(WIX_CURRENT_MEMBER_PATH, { method: "GET", query: { fieldSet: "FULL" } });
    return memberResponseSchema.parse(res).member ?? null;
  } catch (e) {
    if (e instanceof WixApiError && NO_MEMBER_STATUSES.includes(e.status)) return null;
    throw e;
  }
}

/** Encerra a sessão na Wix e manda o navegador para a página de logout dela,
 * que volta para a home do site. A sessão local acaba mesmo se a Wix falhar. */
export async function logout(): Promise<void> {
  const logoutUrl = await requestRedirectUrl({
    logout: { clientId: WIX_CLIENT_ID },
    callbacks: { postFlowUrl: window.location.origin },
  }).finally(clearSession);
  window.location.href = logoutUrl;
}

// ─────────────────────────── internals ───────────────────────────

type Pkce = { codeVerifier: string; codeChallenge: string; state: string };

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

/** Caracteres "unreserved" da RFC 3986, os que a RFC 7636 aceita no verifier. */
const UNRESERVED = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~";
/** Bytes a partir daqui são descartados: 256 não é múltiplo do alfabeto, e
 * usar o resto direto deixaria os primeiros caracteres mais prováveis. */
const UNBIASED_BYTE_LIMIT = 256 - (256 % UNRESERVED.length);

function randomUnreserved(length: number): string {
  let out = "";
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < UNBIASED_BYTE_LIMIT && out.length < length) out += UNRESERVED[byte % UNRESERVED.length];
    }
  }
  return out;
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
