// lib/wix/member-orders.ts
// Pedidos do membro logado, lidos no servidor.
//
// A Wix não tem um "meus pedidos" que o token do próprio membro possa chamar
// (conferido na documentação em 01/12/2026): Search Orders é método de
// administrador — a doc do SDK o chama por `wixClientAdmin`, o exemplo do
// Velo o envolve em `elevate`, e com token de visitante a Wix responde 403
// READ_ORDER_FORBIDDEN. O token de membro só abre um pedido por vez, pelo ID
// (Get Order, usado na confirmação do checkout).
//
// Por isso a busca roda aqui com a chave de API do servidor, filtrada pelo ID
// do membro. Esse ID nunca vem do navegador: sai da própria Wix, que
// responde "Get My Member" para o token que o navegador mandou. E o filtro é
// pelo ID, não pelo e-mail: o site não exige confirmar o e-mail no cadastro,
// então quem cadastrasse o e-mail de outra pessoa veria os pedidos dela.
import "server-only";

import { z } from "zod";

import {
  CURRENCY_CODE,
  ORDER_FULFILLMENT_STATUSES,
  ORDER_PAYMENT_STATUSES,
  ORDER_STATUSES,
  type MemberOrder,
  type OrderStatus,
} from "@/types/member-order";

import { wixAdminRequest } from "./admin-client";
import { isTransientWixFailure, WixApiError } from "./client";
import { WIX_API_BASE, WIX_CURRENT_MEMBER_PATH, WIX_SERVER_TIMEOUT_MS } from "./config";

const SEARCH_ORDERS_PATH = "/ecom/v1/orders/search";

/** Situações de pedido que a conta lista. Sem pedir, a busca da Wix deixa de
 * fora PENDING e REJECTED (e INITIALIZED ela nunca devolve). PENDING entra:
 * a confirmação do checkout já mostrou esse pedido ao comprador como
 * "recebido". REJECTED fica de fora: o pagamento falhou e não houve compra. */
const LISTED_ORDER_STATUSES: readonly OrderStatus[] = ["APPROVED", "PENDING", "CANCELED"];

/** Maior página que a busca aceita (`cursorPaging.limit`). */
const MAX_ORDERS = 100;

const currentMemberResponseSchema = z.looseObject({
  member: z.looseObject({ id: z.string().min(1).nullish() }).nullish(),
});

/** Recorte do `Order` da Wix que a conta mostra. Estrito no que a Wix garante
 * (ID, número, data, nome e quantidade dos itens): um pedido sem isso não é
 * mostrado errado, sai da lista (ver `searchMemberOrders`). Status, moeda e
 * total degradam para `null` — a tela omite o que não souber. */
const wixLineItemSchema = z.looseObject({
  id: z.string().nullish(),
  productName: z.looseObject({ original: z.string(), translated: z.string().nullish() }),
  quantity: z.number().int().positive(),
});

const wixOrderSchema = z.looseObject({
  id: z.string().min(1),
  // A referência diz `number`; os exemplos da própria Wix trazem texto.
  number: z.union([z.string(), z.number().transform(String)]),
  createdDate: z.string().min(1),
  status: z.enum(ORDER_STATUSES).nullish().catch(null),
  paymentStatus: z.enum(ORDER_PAYMENT_STATUSES).nullish().catch(null),
  fulfillmentStatus: z.enum(ORDER_FULFILLMENT_STATUSES).nullish().catch(null),
  currency: z.string().regex(CURRENCY_CODE).nullish().catch(null),
  lineItems: z.array(wixLineItemSchema),
  priceSummary: z
    .looseObject({ total: z.looseObject({ amount: z.string().min(1) }).nullish() })
    .nullish()
    .catch(null),
});
type WixOrder = z.infer<typeof wixOrderSchema>;

/** Só para identificar no log um pedido que ficou de fora. */
const orderIdSchema = z.looseObject({ id: z.string() });

// A Wix omite listas vazias: sem nenhum pedido, `orders` nem vem. Cada pedido
// é validado sozinho em `searchMemberOrders`.
const searchOrdersResponseSchema = z.looseObject({
  orders: z.array(z.unknown()).nullish(),
  metadata: z.looseObject({ hasNext: z.boolean().nullish() }).nullish().catch(null),
});

/**
 * ID do membro dono do token, segundo a própria Wix (o conjunto de campos
 * padrão de "Get My Member", PUBLIC, já traz o `id`). `null` quando a Wix diz
 * que o token não é de um membro (403 para visitante e para token inválido).
 * Falha transitória (rede, tempo esgotado, 429, 5xx) lança: ela não diz nada
 * sobre quem está pedindo.
 */
export async function resolveMemberId(memberAccessToken: string): Promise<string | null> {
  const res = await fetch(`${WIX_API_BASE}${WIX_CURRENT_MEMBER_PATH}`, {
    headers: { Authorization: memberAccessToken },
    signal: AbortSignal.timeout(WIX_SERVER_TIMEOUT_MS),
  });
  if (!res.ok) {
    const error = await WixApiError.fromResponse(res);
    if (isTransientWixFailure(error)) throw error;
    return null;
  }
  return currentMemberResponseSchema.parse(await res.json()).member?.id ?? null;
}

/**
 * Pedidos do membro, do mais novo para o mais antigo (até `MAX_ORDERS`). Um
 * pedido fora do formato esperado (criado à mão no painel, importado) sai da
 * lista com um registro no log, em vez de derrubar a conta inteira.
 */
export async function searchMemberOrders(memberId: string): Promise<MemberOrder[]> {
  const res = await wixAdminRequest(SEARCH_ORDERS_PATH, {
    search: {
      filter: {
        "buyerInfo.memberId": { $eq: memberId },
        status: { $in: LISTED_ORDER_STATUSES },
      },
      sort: [{ fieldName: "createdDate", order: "DESC" }],
      cursorPaging: { limit: MAX_ORDERS },
    },
  });
  const { orders, metadata } = searchOrdersResponseSchema.parse(res);
  if (metadata?.hasNext) {
    console.warn(`A member has more than ${MAX_ORDERS} orders; only the latest ${MAX_ORDERS} are listed.`);
  }

  return (orders ?? []).flatMap((rawOrder) => {
    const parsed = wixOrderSchema.safeParse(rawOrder);
    if (parsed.success) return [toMemberOrder(parsed.data)];
    const orderId = orderIdSchema.safeParse(rawOrder).data?.id ?? "(no id)";
    console.error(`Wix order ${orderId} left out of the account: unexpected shape.`, z.prettifyError(parsed.error));
    return [];
  });
}

function toMemberOrder(order: WixOrder): MemberOrder {
  const amount = order.priceSummary?.total?.amount;
  return {
    id: order.id,
    number: order.number,
    createdDate: order.createdDate,
    status: order.status ?? null,
    paymentStatus: order.paymentStatus ?? null,
    fulfillmentStatus: order.fulfillmentStatus ?? null,
    items: order.lineItems.map((item, index) => ({
      id: item.id ?? `item-${index}`,
      // `translated` é o nome na língua do comprador; sem tradução, a Wix
      // repete o original.
      name: item.productName.translated ?? item.productName.original,
      quantity: item.quantity,
    })),
    total: amount && order.currency ? { amount, currency: order.currency } : null,
  };
}
