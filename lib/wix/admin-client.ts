// lib/wix/admin-client.ts
// Chamadas à API REST da Wix como administrador do site, só no servidor. A
// chave de API é segredo: dá acesso a dados de todos os clientes (pedidos,
// por exemplo), então nunca vai para o navegador nem para `NEXT_PUBLIC_*`.
// Autenticação conforme
// https://dev.wix.com/docs/api-reference/articles/authentication/rest-api-authentication
// (a chave no `Authorization` e o site no `wix-site-id`).
import "server-only";

import { WixApiError } from "./client";
import { WIX_API_BASE, WIX_METASITE_ID, WIX_SERVER_TIMEOUT_MS } from "./config";

/** A chave de API da Wix (`WIX_ADMIN_API_KEY`) não está no ambiente do
 * servidor — nada a ver com o pedido em si, então tentar de novo não
 * adianta. */
export class WixAdminNotConfiguredError extends Error {
  constructor() {
    super("WIX_ADMIN_API_KEY is not set on the server.");
    this.name = "WixAdminNotConfiguredError";
  }
}

/**
 * `POST` na API da Wix com a chave de API do servidor. Resposta não-2xx lança
 * `WixApiError`; sem a chave, lança `WixAdminNotConfiguredError` antes de
 * qualquer chamada; sem resposta em `WIX_SERVER_TIMEOUT_MS`, o `fetch` desiste
 * e lança. O corpo volta como `unknown`: quem chama valida o recorte que usa
 * com um schema Zod.
 *
 * A chave é lida a cada chamada, e não no carregamento do módulo, para valer o
 * que estiver no ambiente agora.
 */
export async function wixAdminRequest(path: string, body: unknown): Promise<unknown> {
  const apiKey = process.env.WIX_ADMIN_API_KEY;
  if (!apiKey) throw new WixAdminNotConfiguredError();

  const res = await fetch(`${WIX_API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey,
      "wix-site-id": WIX_METASITE_ID,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(WIX_SERVER_TIMEOUT_MS),
  });

  if (!res.ok) throw await WixApiError.fromResponse(res);
  return await res.json();
}
