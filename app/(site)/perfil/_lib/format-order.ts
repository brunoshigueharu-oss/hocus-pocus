import type { MemberOrder } from "@/types/member-order";

/**
 * Formatação dos pedidos na conta. Roda no navegador sem risco de erro de
 * hidratação (o motivo de `lib/format.ts` ser `server-only`): os pedidos só
 * chegam depois que a página monta, nada disso é renderizado no servidor. E o
 * fuso é fixo — loja no Brasil, data no horário de Brasília, seja qual for o
 * relógio do aparelho de quem olha.
 */
const ORDER_TIME_ZONE = "America/Sao_Paulo";

const orderDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ORDER_TIME_ZONE,
});

/** "1 de dezembro de 2026". Data inválida vira texto vazio. */
export function formatOrderDate(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  return Number.isNaN(date.getTime()) ? "" : orderDateFormatter.format(date);
}

/** "R$ 119,99" a partir do total decimal da Wix ("119.99"). */
export function formatOrderTotal({ amount, currency }: NonNullable<MemberOrder["total"]>): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value);
}
