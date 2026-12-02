import { getMemberAccessToken } from "@/lib/wix/client";
import { memberOrdersResponseSchema, type MemberOrder } from "@/types/member-order";

const MEMBER_ORDERS_URL = "/api/member/orders";
const HTTP_UNAUTHORIZED = 401;
const HTTP_SERVICE_UNAVAILABLE = 503;

export type MemberOrdersResult =
  | { state: "ready"; orders: MemberOrder[] }
  /** A Wix não reconhece mais a sessão deste navegador como de um membro
   * (ou ela acabou em outra aba): a pessoa precisa entrar de novo. */
  | { state: "signed-out" }
  /** O servidor ainda não consegue consultar a Wix (falta a chave de API):
   * tentar de novo não adianta. */
  | { state: "unavailable" }
  /** A consulta falhou (rede, Wix); tentar de novo pode dar certo. */
  | { state: "error" };

/**
 * Pedidos de quem está logado, pela rota do próprio site — a Wix não deixa o
 * token do membro listar pedidos direto (ver `lib/wix/member-orders.ts`).
 *
 * Roda no navegador, uma exceção à regra de Client Component não buscar
 * dados: o token do membro só existe aqui (`localStorage`), e sem ele o
 * servidor não tem como saber de quem são os pedidos. O dado em si é lido no
 * servidor.
 *
 * Nunca rejeita: qualquer falha vira um dos estados acima.
 */
export async function fetchMemberOrders(): Promise<MemberOrdersResult> {
  try {
    const memberToken = await getMemberAccessToken();
    if (!memberToken) return { state: "signed-out" };

    const res = await fetch(MEMBER_ORDERS_URL, {
      headers: { Authorization: memberToken },
      cache: "no-store",
    });
    if (res.status === HTTP_UNAUTHORIZED) return { state: "signed-out" };
    if (res.status === HTTP_SERVICE_UNAVAILABLE) return { state: "unavailable" };
    if (!res.ok) throw new Error(`Member orders request failed with status ${res.status}.`);

    return { state: "ready", orders: memberOrdersResponseSchema.parse(await res.json()).orders };
  } catch (error) {
    console.error(error);
    return { state: "error" };
  }
}
