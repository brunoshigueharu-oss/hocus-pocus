// lib/wix/client.ts
// Transporte REST client-only pro Wix headless — porta de
// wix-vibe-headless/references/shared/app/rest/wix-client.js. Plain fetch,
// sem SDK. Guarda `typeof window` pra nunca rodar em Server Component.
import { z } from "zod";

import { WIX_API_BASE, WIX_CLIENT_ID } from "./config";

const OAUTH_TOKEN_URL = `${WIX_API_BASE}/oauth2/token`;

type TokenRole = "visitor" | "member";

type StoredToken = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  role: TokenRole;
};

const TOKEN_STORAGE_KEY = `wix-visitor-token-${WIX_CLIENT_ID}`;
let tokenCache: StoredToken | null = null;

function loadToken(): StoredToken | null {
  if (tokenCache) return tokenCache;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (raw) tokenCache = JSON.parse(raw) as StoredToken;
  } catch {
    /* ignore disabled/full storage */
  }
  return tokenCache;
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

/** Recorte de `redirectSession` que as Redirect Sessions (login, logout,
 * pagamento) devolvem — só a URL pra onde mandar o browser. */
export const redirectSessionResponseSchema = z.object({
  redirectSession: z.object({ fullUrl: z.string().optional() }).optional(),
});

type MintBody =
  | { clientId: string; grantType: "anonymous" }
  | { clientId: string; grantType: "refresh_token"; refreshToken: string };

async function mintToken(body: MintBody): Promise<Omit<StoredToken, "role">> {
  const res = await fetch(OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await WixApiError.fromResponse(res);
  const data = tokenResponseSchema.parse(await res.json());
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

/** Grava tokens de membro no cliente compartilhado após login/cadastro bem-sucedido. */
export function setSessionTokens({
  accessToken,
  refreshToken,
  expiresIn,
}: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}) {
  saveToken({
    accessToken,
    refreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
    role: "member",
  });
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

/** true quando há um membro logado neste cliente (vs. visitante anônimo). */
export function isMember(): boolean {
  return loadToken()?.role === "member";
}

/** Margem antes do vencimento em que o token já é tratado como vencido. */
const TOKEN_EXPIRY_MARGIN_MS = 60_000;

let pendingToken: Promise<string> | null = null;

/**
 * Token de acesso bruto do cliente atual (visitante ou membro), renovado
 * quando preciso. Exportado porque `components/admin-gate.tsx` manda esse
 * token pro servidor num header `Authorization` — o servidor não tem acesso
 * ao `localStorage`.
 *
 * Requisições concorrentes compartilham a mesma renovação (`pendingToken`):
 * sem isso cada uma renovaria por conta própria e, se a Wix girar o refresh
 * token, a que perdesse a corrida rebaixaria a sessão pra visitante.
 */
export function getAccessToken(): Promise<string> {
  const cached = loadToken();
  if (cached && cached.expiresAt > Date.now() + TOKEN_EXPIRY_MARGIN_MS) {
    return Promise.resolve(cached.accessToken);
  }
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
      const withRole: StoredToken = { ...refreshed, role: cached.role || "visitor" };
      saveToken(withRole);
      return withRole.accessToken;
    } catch (e) {
      // Falha de rede (`TypeError` do fetch) ou 5xx não diz nada sobre a
      // sessão: propaga, pra não deslogar um membro por causa de uma
      // oscilação. Qualquer outra — o endpoint recusou o refresh token (4xx)
      // ou respondeu algo que não é um token — significa que esta sessão
      // não tem mais como ser renovada, e o cliente recomeça como visitante.
      const isTransient = e instanceof TypeError || (e instanceof WixApiError && e.status >= 500);
      if (isTransient) throw e;
    }
  }
  const fresh = await mintToken({ clientId: WIX_CLIENT_ID, grantType: "anonymous" });
  const withRole: StoredToken = { ...fresh, role: "visitor" };
  saveToken(withRole);
  return withRole.accessToken;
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
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
};

/**
 * Chama a API REST da Wix com o token do cliente atual. Toda resposta não-2xx
 * lança `WixApiError`. O corpo volta como `unknown` (`undefined` num 204):
 * quem chama valida o recorte que usa com um schema Zod.
 */
export async function wixApiRequest(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = "POST", body, query } = options;
  const token = await getAccessToken();

  const url = new URL(path.startsWith("http") ? path : `${WIX_API_BASE}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) url.searchParams.append(k, item);
      } else {
        url.searchParams.set(k, v);
      }
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: token, // Wix espera o token cru, sem prefixo "Bearer"
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) throw await WixApiError.fromResponse(res);
  if (res.status === 204) return undefined;
  return await res.json();
}
