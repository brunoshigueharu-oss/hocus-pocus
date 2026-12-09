// lib/wix/client.ts
// Transporte REST pro Wix headless — porta de
// wix-vibe-headless/references/shared/app/rest/wix-client.js. Plain fetch,
// sem SDK. A sessão (token guardado, `wixApiRequest` e o que depende dele) é
// só do navegador: no servidor o token ficaria na memória do módulo, dividido
// entre os pedidos de todo mundo. O servidor usa daqui só o que não toca
// nela: `mintToken`, `WixApiError` e `isTransientWixFailure`.
import { z } from "zod";

import { WIX_API_BASE, WIX_BROWSER_TIMEOUT_MS, WIX_CLIENT_ID } from "./config";

const OAUTH_TOKEN_URL = `${WIX_API_BASE}/oauth2/token`;
const REDIRECT_SESSION_PATH = "/_api/redirects-api/v1/redirect-session";

const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR = 500;

/** Token como fica guardado no navegador. Validado na leitura: registro
 * corrompido ou de uma versão antiga do site vale como "sem token", e o
 * próximo pedido emite um de visitante. */
const storedTokenSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number(),
  role: z.enum(["visitor", "member"]),
});
type StoredToken = z.infer<typeof storedTokenSchema>;

/** Tokens recém-emitidos pelo endpoint OAuth, com `expiresAt` já em epoch ms. */
export type MintedToken = Omit<StoredToken, "role">;

const TOKEN_STORAGE_KEY = `wix-visitor-token-${WIX_CLIENT_ID}`;
let tokenCache: StoredToken | null = null;

function loadToken(): StoredToken | null {
  if (tokenCache || typeof window === "undefined") return tokenCache;
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (raw) tokenCache = storedTokenSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    /* storage desabilitado ou JSON corrompido: fica sem token */
  }
  return tokenCache;
}

/** O token como está guardado agora, sem a cópia em memória desta aba. */
function reloadToken(): StoredToken | null {
  tokenCache = null;
  return loadToken();
}

function saveToken(t: StoredToken) {
  tokenCache = t;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(t));
  } catch {
    /* ignore */
  }
}

const tokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number(),
});

/** Corpos aceitos pelo endpoint de token. ⚠️ Shapes exatos da Wix — mudar um
 * campo (inclusive no `authorization_code`, que fecha o login direto de
 * `members-auth.ts`) faz a Wix responder 400. `redirectUri` só vai na troca
 * do código quando o pedido de autorização também levou um. */
type MintBody =
  | { clientId: string; grantType: "anonymous" }
  | { clientId: string; grantType: "refresh_token"; refreshToken: string }
  | {
      clientId: string;
      grantType: "authorization_code";
      code: string;
      codeVerifier: string;
      redirectUri?: string;
    };

/** Emite tokens no endpoint OAuth da Wix. Resposta não-2xx lança
 * `WixApiError`; uma 2xx que não seja um token lança erro de validação.
 * Sem `signal` vale o prazo do navegador; o servidor passa o dele (ver
 * `WIX_SERVER_TIMEOUT_MS`). Sem prazo, uma conexão pendurada prenderia a
 * renovação do token — e, com ela, toda chamada seguinte (`pendingToken`). */
export async function mintToken(
  body: MintBody,
  signal: AbortSignal = AbortSignal.timeout(WIX_BROWSER_TIMEOUT_MS),
): Promise<MintedToken> {
  const res = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw await WixApiError.fromResponse(res);
  const data = tokenResponseSchema.parse(await res.json());
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

/** Grava os tokens de membro recém-emitidos (login/cadastro bem-sucedido) no
 * cliente compartilhado: a partir daqui, toda chamada vai como esse membro. */
export function setSessionTokens(token: MintedToken) {
  saveToken({ ...token, role: "member" });
}

/** Limpa a sessão local — chamar no logout. */
export function clearSession() {
  tokenCache = null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Chama `callback` quando a sessão guardada muda em OUTRA aba (entrar, sair ou
 * renovar o token): o evento `storage` só dispara nas outras abas. A cópia em
 * memória desta aba é descartada antes, então quem for avisado já lê o que a
 * outra aba gravou — sem isso, sair numa aba deixava as demais usando o token
 * antigo. Devolve a função que cancela a escuta.
 */
export function onSessionChangedElsewhere(callback: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    // `key` nulo: o storage inteiro foi limpo.
    if (event.key !== null && event.key !== TOKEN_STORAGE_KEY) return;
    tokenCache = null;
    callback();
  }
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}

/** true quando há um membro logado neste cliente (vs. visitante anônimo). */
export function isMember(): boolean {
  return loadToken()?.role === "member";
}

/**
 * Falha que não diz nada sobre o pedido em si: sem resposta (rede fora — o
 * `fetch` lança `TypeError` — ou prazo esgotado, um `DOMException`
 * `TimeoutError`), limite de requisições ou instabilidade da Wix.
 * Tentar de novo mais tarde pode dar certo; qualquer outra recusa é a
 * resposta da Wix ao pedido.
 */
export function isTransientWixFailure(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof DOMException && error.name === "TimeoutError") return true;
  return (
    error instanceof WixApiError &&
    (error.status === HTTP_TOO_MANY_REQUESTS || error.status >= HTTP_SERVER_ERROR)
  );
}

/** Margem antes do vencimento em que o token já é tratado como vencido. */
const TOKEN_EXPIRY_MARGIN_MS = 60_000;

function isFresh(token: StoredToken): boolean {
  return token.expiresAt > Date.now() + TOKEN_EXPIRY_MARGIN_MS;
}

let pendingToken: Promise<string> | null = null;

/**
 * Token de acesso bruto do cliente atual (visitante ou membro), renovado
 * quando preciso.
 *
 * Requisições concorrentes compartilham a mesma renovação (`pendingToken`):
 * sem isso cada uma renovaria por conta própria e, se a Wix girar o refresh
 * token, a que perdesse a corrida rebaixaria a sessão pra visitante.
 */
function getAccessToken(): Promise<string> {
  const cached = loadToken();
  if (cached && isFresh(cached)) return Promise.resolve(cached.accessToken);
  pendingToken ??= renewToken(cached).finally(() => {
    pendingToken = null;
  });
  return pendingToken;
}

async function renewToken(cached: StoredToken | null): Promise<string> {
  if (cached?.refreshToken) {
    try {
      const refreshed = await mintToken({
        clientId: WIX_CLIENT_ID,
        grantType: "refresh_token",
        refreshToken: cached.refreshToken,
      });
      saveToken({ ...refreshed, role: cached.role });
      return refreshed.accessToken;
    } catch (e) {
      // Falha transitória não diz nada sobre a sessão: propaga, pra não
      // deslogar um membro por causa de uma oscilação. Qualquer outra — o
      // endpoint recusou o refresh token (4xx) ou respondeu algo que não é um
      // token — significa que esta sessão não tem mais como ser renovada, e o
      // cliente recomeça como visitante.
      if (isTransientWixFailure(e)) throw e;
      // A não ser que outra aba já tenha renovado: se a Wix gira o refresh
      // token, quem perde a corrida é recusado com um token que só ficou
      // velho. Vale o que a outra aba guardou, em vez de gravar um visitante
      // por cima da sessão dela.
      const stored = reloadToken();
      if (stored && stored.refreshToken !== cached.refreshToken) {
        return isFresh(stored) ? stored.accessToken : renewToken(stored);
      }
    }
  }
  const fresh = await mintToken({ clientId: WIX_CLIENT_ID, grantType: "anonymous" });
  saveToken({ ...fresh, role: "visitor" });
  return fresh.accessToken;
}

/**
 * Token de acesso do membro logado, renovado quando preciso — o que o
 * navegador mostra ao servidor do próprio site para provar quem está pedindo
 * (o servidor confere na Wix; ver `app/api/member/orders`). `null` sem membro,
 * inclusive quando a renovação rebaixou a sessão a visitante.
 */
export async function getMemberAccessToken(): Promise<string | null> {
  if (!isMember()) return null;
  const token = await getAccessToken();
  return isMember() ? token : null;
}

/** Resposta não-2xx da Wix. `body` é o JSON de erro quando há um, senão o
 * texto cru. */
export class WixApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Wix API error ${status}: ${typeof body === "string" ? body : JSON.stringify(body)}`);
    this.name = "WixApiError";
  }

  static async fromResponse(res: Response): Promise<WixApiError> {
    const text = await res.text().catch(() => "");
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      /* corpo não é JSON — fica o texto */
    }
    return new WixApiError(res.status, body);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  query?: Record<string, string>;
};

/**
 * Chama a API REST da Wix com o token do cliente atual. `path` é sempre um
 * caminho da API (`/ecom/v1/...`): o token nunca sai para outro host. Toda
 * resposta não-2xx lança `WixApiError`, e sem resposta em
 * `WIX_BROWSER_TIMEOUT_MS` o `fetch` desiste e lança. O corpo volta como `unknown`
 * (`undefined` num 204): quem chama valida o recorte que usa com um schema Zod.
 */
export async function wixApiRequest(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = "POST", body, query } = options;

  const url = new URL(`${WIX_API_BASE}${path}`);
  if (url.origin !== WIX_API_BASE) {
    throw new Error("wixApiRequest only calls paths of the Wix API.");
  }
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);

  const token = await getAccessToken();
  const res = await fetch(url.toString(), {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: token, // Wix espera o token cru, sem prefixo "Bearer"
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(WIX_BROWSER_TIMEOUT_MS),
  });

  if (!res.ok) throw await WixApiError.fromResponse(res);
  if (res.status === 204) return undefined;
  return await res.json();
}

/** Recorte da resposta de uma Redirect Session: a URL para onde mandar o
 * navegador. Só `https`: a página inteira vai para esse endereço, e nada além
 * de uma página da Wix deveria chegar aqui. */
const redirectSessionResponseSchema = z.object({
  redirectSession: z.object({ fullUrl: z.url({ protocol: /^https$/ }) }),
});

/**
 * Cria uma Redirect Session da Wix — login, logout ou pagamento, conforme o
 * `body` — e devolve a URL da página hospedada pela Wix. Resposta sem a URL
 * lança.
 */
export async function requestRedirectUrl(body: Record<string, unknown>): Promise<string> {
  const res = await wixApiRequest(REDIRECT_SESSION_PATH, { body });
  return redirectSessionResponseSchema.parse(res).redirectSession.fullUrl;
}
