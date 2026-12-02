import type {
  MemberOrder,
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from "@/types/member-order";

/** Variantes do `Badge` que a conta usa: concluído (`secondary`), em
 * andamento (`outline`) e problema (`destructive`). */
type OrderBadgeVariant = "secondary" | "outline" | "destructive";

export type OrderBadge = {
  kind: "order" | "payment" | "fulfillment";
  label: string;
  variant: OrderBadgeVariant;
};

type BadgeLook = Omit<OrderBadge, "kind">;

const PAYMENT_BADGES: Record<OrderPaymentStatus, BadgeLook> = {
  PAID: { label: "Pago", variant: "secondary" },
  NOT_PAID: { label: "Aguardando pagamento", variant: "outline" },
  PENDING: { label: "Pagamento em processamento", variant: "outline" },
  // Pela doc da Wix: pagamento recebido, mas ainda não confirmado pelo
  // provedor (em geral porque o cadastro da loja nele não terminou). Para
  // quem comprou, é o mesmo "em processamento".
  PENDING_MERCHANT: { label: "Pagamento em processamento", variant: "outline" },
  PARTIALLY_PAID: { label: "Pago em parte", variant: "outline" },
  PARTIALLY_REFUNDED: { label: "Reembolsado em parte", variant: "secondary" },
  FULLY_REFUNDED: { label: "Reembolsado", variant: "secondary" },
  CANCELED: { label: "Pagamento cancelado", variant: "destructive" },
  DECLINED: { label: "Pagamento recusado", variant: "destructive" },
};

// "Entrega" na Wix é o envio feito pela loja (fulfillment): o pedido sai como
// enviado quando a editora despacha, não quando chega.
const FULFILLMENT_BADGES: Record<OrderFulfillmentStatus, BadgeLook> = {
  NOT_FULFILLED: { label: "Aguardando envio", variant: "outline" },
  PARTIALLY_FULFILLED: { label: "Enviado em parte", variant: "outline" },
  FULFILLED: { label: "Enviado", variant: "secondary" },
};

const CANCELED_ORDER_BADGE: OrderBadge = {
  kind: "order",
  label: "Pedido cancelado",
  variant: "destructive",
};

/** Situações de pagamento que não acrescentam nada a "Pedido cancelado". Um
 * cancelado que foi pago ou reembolsado continua mostrando o pagamento. */
const PAYMENT_IMPLIED_BY_CANCELLATION: ReadonlySet<OrderPaymentStatus> = new Set([
  "NOT_PAID",
  "CANCELED",
  "DECLINED",
]);

/**
 * Selos de situação de um pedido, na ordem em que aparecem. O envio só entra
 * em pedido aprovado: antes do pagamento, "aguardando envio" é ruído, e um
 * pedido cancelado não vai ser enviado. Status desconhecido (`null`) não vira
 * selo.
 */
export function getOrderBadges(
  order: Pick<MemberOrder, "status" | "paymentStatus" | "fulfillmentStatus">,
): OrderBadge[] {
  const { status, paymentStatus, fulfillmentStatus } = order;
  const isCanceled = status === "CANCELED";
  const badges: OrderBadge[] = [];

  if (isCanceled) badges.push(CANCELED_ORDER_BADGE);

  if (paymentStatus && !(isCanceled && PAYMENT_IMPLIED_BY_CANCELLATION.has(paymentStatus))) {
    badges.push({ kind: "payment", ...PAYMENT_BADGES[paymentStatus] });
  }

  if (status === "APPROVED" && fulfillmentStatus) {
    badges.push({ kind: "fulfillment", ...FULFILLMENT_BADGES[fulfillmentStatus] });
  }

  return badges;
}
