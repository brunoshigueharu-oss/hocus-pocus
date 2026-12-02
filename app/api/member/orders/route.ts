import { WixAdminNotConfiguredError } from "@/lib/wix/admin-client";
import { resolveMemberId, searchMemberOrders } from "@/lib/wix/member-orders";
import type { MemberOrdersResponse } from "@/types/member-order";

const HTTP_UNAUTHORIZED = 401;
const HTTP_BAD_GATEWAY = 502;
const HTTP_SERVICE_UNAVAILABLE = 503;

/** Pedido é dado pessoal: nenhum cache guarda a resposta. */
const PRIVATE_NO_STORE = { "Cache-Control": "private, no-store" };

/** Por que a lista não veio: `unauthenticated` (a Wix não reconhece o token
 * como de um membro), `unavailable` (o servidor ainda não tem a chave de API
 * da Wix) ou `upstream` (a Wix falhou ou respondeu algo inesperado). */
type MemberOrdersErrorCode = "unauthenticated" | "unavailable" | "upstream";

function errorResponse(error: MemberOrdersErrorCode, status: number): Response {
  return Response.json({ error }, { status, headers: PRIVATE_NO_STORE });
}

/**
 * Pedidos de quem está logado. O navegador manda no `Authorization` o mesmo
 * token de membro que usa com a Wix; quem diz de quem ele é é a própria Wix
 * (`resolveMemberId`), e só então a busca roda, filtrada por esse membro. Ver
 * `lib/wix/member-orders.ts`.
 */
export async function GET(request: Request): Promise<Response> {
  const memberToken = request.headers.get("authorization");
  if (!memberToken) return errorResponse("unauthenticated", HTTP_UNAUTHORIZED);

  try {
    const memberId = await resolveMemberId(memberToken);
    if (!memberId) return errorResponse("unauthenticated", HTTP_UNAUTHORIZED);

    const body: MemberOrdersResponse = { orders: await searchMemberOrders(memberId) };
    return Response.json(body, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    console.error(error);
    if (error instanceof WixAdminNotConfiguredError) {
      return errorResponse("unavailable", HTTP_SERVICE_UNAVAILABLE);
    }
    return errorResponse("upstream", HTTP_BAD_GATEWAY);
  }
}
