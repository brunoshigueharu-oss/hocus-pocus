import { z } from "zod";

/**
 * Pedido de um membro como a rota `GET /api/member/orders` o entrega ao
 * navegador: recorte do `Order` da Wix eCommerce
 * (https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/order-object).
 * O servidor monta (`lib/wix/member-orders.ts`) e a página valida de novo ao
 * receber.
 *
 * Os três status são os enums da Wix. Um valor que este site não conhece
 * chega como `null`, e a tela omite o selo em vez de inventar uma situação.
 */
export const ORDER_STATUSES = ["INITIALIZED", "APPROVED", "CANCELED", "PENDING", "REJECTED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PAYMENT_STATUSES = [
  "NOT_PAID",
  "PAID",
  "PARTIALLY_REFUNDED",
  "FULLY_REFUNDED",
  "PENDING",
  "PARTIALLY_PAID",
  "PENDING_MERCHANT",
  "CANCELED",
  "DECLINED",
] as const;
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number];

export const ORDER_FULFILLMENT_STATUSES = ["NOT_FULFILLED", "FULFILLED", "PARTIALLY_FULFILLED"] as const;
export type OrderFulfillmentStatus = (typeof ORDER_FULFILLMENT_STATUSES)[number];

/** Código de moeda ISO-4217 ("BRL"), o formato que a Wix usa em `currency`. */
export const CURRENCY_CODE = /^[A-Z]{3}$/;

export const memberOrderSchema = z.object({
  id: z.string(),
  /** Número que o comprador vê no e-mail e na confirmação da compra. */
  number: z.string(),
  /** Data e hora em ISO-8601 (UTC). */
  createdDate: z.string(),
  status: z.enum(ORDER_STATUSES).nullable(),
  paymentStatus: z.enum(ORDER_PAYMENT_STATUSES).nullable(),
  fulfillmentStatus: z.enum(ORDER_FULFILLMENT_STATUSES).nullable(),
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      quantity: z.number().int().positive(),
    }),
  ),
  /** Total depois de descontos, frete e impostos; `amount` é decimal em
   * texto ("119.99"), como a Wix manda. */
  total: z.object({ amount: z.string(), currency: z.string().regex(CURRENCY_CODE) }).nullable(),
});
export type MemberOrder = z.infer<typeof memberOrderSchema>;

export const memberOrdersResponseSchema = z.object({ orders: z.array(memberOrderSchema) });
export type MemberOrdersResponse = z.infer<typeof memberOrdersResponseSchema>;
