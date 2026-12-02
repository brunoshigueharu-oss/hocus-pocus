import { describe, expect, it } from "vitest";

import type { MemberOrder } from "@/types/member-order";

import { getOrderBadges } from "./order-status";

type Statuses = Pick<MemberOrder, "status" | "paymentStatus" | "fulfillmentStatus">;

function labels(order: Statuses) {
  return getOrderBadges(order).map(({ label, variant }) => `${label} (${variant})`);
}

describe("getOrderBadges", () => {
  it("pedido pago e ainda não enviado", () => {
    expect(labels({ status: "APPROVED", paymentStatus: "PAID", fulfillmentStatus: "NOT_FULFILLED" })).toEqual([
      "Pago (secondary)",
      "Aguardando envio (outline)",
    ]);
  });

  it("pedido pago e enviado", () => {
    expect(labels({ status: "APPROVED", paymentStatus: "PAID", fulfillmentStatus: "FULFILLED" })).toEqual([
      "Pago (secondary)",
      "Enviado (secondary)",
    ]);
  });

  it("antes do pagamento não fala de envio", () => {
    expect(labels({ status: "PENDING", paymentStatus: "NOT_PAID", fulfillmentStatus: "NOT_FULFILLED" })).toEqual([
      "Aguardando pagamento (outline)",
    ]);
    expect(labels({ status: "PENDING", paymentStatus: "PENDING_MERCHANT", fulfillmentStatus: null })).toEqual([
      "Pagamento em processamento (outline)",
    ]);
  });

  it("pedido cancelado e reembolsado mostra os dois, sem envio", () => {
    expect(
      labels({ status: "CANCELED", paymentStatus: "FULLY_REFUNDED", fulfillmentStatus: "NOT_FULFILLED" }),
    ).toEqual(["Pedido cancelado (destructive)", "Reembolsado (secondary)"]);
  });

  it("pedido cancelado sem pagamento não repete o cancelamento", () => {
    expect(labels({ status: "CANCELED", paymentStatus: "CANCELED", fulfillmentStatus: "NOT_FULFILLED" })).toEqual([
      "Pedido cancelado (destructive)",
    ]);
    expect(labels({ status: "CANCELED", paymentStatus: "NOT_PAID", fulfillmentStatus: null })).toEqual([
      "Pedido cancelado (destructive)",
    ]);
  });

  it("status desconhecido não vira selo", () => {
    expect(labels({ status: null, paymentStatus: null, fulfillmentStatus: null })).toEqual([]);
    expect(labels({ status: "APPROVED", paymentStatus: null, fulfillmentStatus: "PARTIALLY_FULFILLED" })).toEqual([
      "Enviado em parte (outline)",
    ]);
  });
});
