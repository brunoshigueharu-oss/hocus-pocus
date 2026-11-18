import "server-only";

import { WIX_API_BASE, WIX_CURRENT_MEMBER_PATH } from "./config";

/**
 * Lê o token do membro do header `Authorization` de uma Request server-side
 * (Route Handler) e resolve a identidade **chamando a própria API da Wix com
 * esse token** — nunca aceitar um e-mail que o client alegue ser o seu, já
 * que o Route Handler roda fora do alcance do `localStorage` e não tem outra
 * forma de saber quem está do outro lado.
 */
export async function resolveMemberFromRequest(
  request: Request,
): Promise<{ email: string; id: string } | null> {
  const auth = request.headers.get("authorization");
  if (!auth) return null;

  const res = await fetch(`${WIX_API_BASE}${WIX_CURRENT_MEMBER_PATH}`, {
    method: "GET",
    headers: { Authorization: auth },
  });
  // 4xx: a Wix não reconhece o token como um membro. 5xx não diz nada sobre
  // quem está pedindo — propaga, pra não responder "não autenticado" por uma
  // falha do outro lado.
  if (res.status >= 500) throw new Error(`Wix Members API falhou: ${res.status}`);
  if (!res.ok) return null;

  const data = await res.json();
  const email: string | undefined = data?.member?.loginEmail;
  const id: string | undefined = data?.member?.id;
  if (!email || !id) return null;
  return { email, id };
}
