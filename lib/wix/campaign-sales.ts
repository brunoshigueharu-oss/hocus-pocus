// lib/wix/campaign-sales.ts
// Quanto a campanha já vendeu, somado dos pedidos da loja, no servidor.
//
// A busca de pedidos é método de administrador (ver `member-orders.ts`), então
// roda com a chave de API do servidor. Sem a chave, ou com a Wix fora do ar,
// lança: quem chama decide o valor de reserva (o `raised` escrito à mão em
// `lib/data/campaigns.ts`).
import "server-only";

import { z } from "zod";

import { wixAdminRequest } from "./admin-client";

const SEARCH_ORDERS_PATH = "/ecom/v1/orders/search";

/** Maior página que a busca aceita (`cursorPaging.limit`). */
const PAGE_SIZE = 100;

/** Teto de páginas: 5.000 pedidos. Só para uma resposta estranha da Wix (o
 * mesmo cursor para sempre) não prender a página num laço. */
const MAX_PAGES = 50;

/** Pagamento que conta como venda. Fica de fora o que não foi pago (boleto ou
 * Pix em aberto) e o que foi devolvido por inteiro, como os pedidos de teste
 * de R$ 1, que são reembolsados. */
const COUNTED_PAYMENT_STATUSES = new Set(["PAID", "PARTIALLY_REFUNDED"]);

const CENTS_PER_UNIT = 100;

const lineItemSchema = z.looseObject({
  catalogReference: z.looseObject({ catalogItemId: z.string().nullish() }).nullish(),
  quantity: z.number().int().nonnegative(),
  /** Unidades devolvidas; a Wix omite quando não houve devolução. */
  refundQuantity: z.number().int().nonnegative().nullish(),
  /** Preço de uma unidade, já com desconto ("169.90"). */
  price: z.looseObject({ amount: z.string().min(1) }),
});

const orderSchema = z.looseObject({
  paymentStatus: z.string().nullish(),
  currency: z.string().nullish(),
  lineItems: z.array(z.unknown()).nullish(),
});

const searchResponseSchema = z.looseObject({
  orders: z.array(z.unknown()).nullish(),
  metadata: z
    .looseObject({
      hasNext: z.boolean().nullish(),
      cursors: z.looseObject({ next: z.string().nullish() }).nullish(),
    })
    .nullish(),
});

/** "169.90" → 16990. Valor ilegível conta zero, em vez de virar `NaN` na barra. */
function toCents(amount: string): number {
  const value = Number(amount);
  return Number.isFinite(value) ? Math.round(value * CENTS_PER_UNIT) : 0;
}

/**
 * Soma, em centavos, o que os pedidos venderam dos produtos dados: preço com
 * desconto × unidades não devolvidas, só em pedidos pagos na moeda pedida.
 * Frete e outros produtos do mesmo pedido ficam de fora.
 */
export function sumProductSales(
  orders: readonly unknown[],
  productIds: ReadonlySet<string>,
  currency: string,
): number {
  let total = 0;
  for (const rawOrder of orders) {
    const order = orderSchema.safeParse(rawOrder).data;
    if (!order || !COUNTED_PAYMENT_STATUSES.has(order.paymentStatus ?? "")) continue;
    if (order.currency !== currency) continue;

    for (const rawItem of order.lineItems ?? []) {
      const item = lineItemSchema.safeParse(rawItem).data;
      const productId = item?.catalogReference?.catalogItemId;
      if (!item || !productId || !productIds.has(productId)) continue;

      const keptUnits = Math.max(item.quantity - (item.refundQuantity ?? 0), 0);
      total += toCents(item.price.amount) * keptUnits;
    }
  }
  return total;
}

/**
 * Vendas dos produtos dados em todos os pedidos aprovados da loja, em
 * centavos. Lança sem a chave de API ou quando a Wix falha.
 */
export async function getProductSalesTotal(
  productIds: readonly string[],
  currency: string,
): Promise<number> {
  const ids = new Set(productIds);
  let total = 0;
  let cursor: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await wixAdminRequest(SEARCH_ORDERS_PATH, {
      search: {
        // Com cursor, a Wix não aceita filtro de novo: ele já vem no cursor.
        ...(cursor
          ? { cursorPaging: { limit: PAGE_SIZE, cursor } }
          : {
              filter: { status: { $eq: "APPROVED" } },
              cursorPaging: { limit: PAGE_SIZE },
            }),
      },
    });
    const { orders, metadata } = searchResponseSchema.parse(res);
    total += sumProductSales(orders ?? [], ids, currency);

    const next = metadata?.cursors?.next;
    if (!metadata?.hasNext || !next) return total;
    cursor = next;
  }

  console.warn(`Campaign sales stopped after ${MAX_PAGES} pages of orders; the total may be low.`);
  return total;
}
