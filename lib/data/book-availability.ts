import type { BookStatus } from "./schemas";

/**
 * Política única de "dá pra comprar?" — vitrine, carrinho e checkout leem
 * daqui, em vez de cada um interpretar `status` e `wixProductId` por conta
 * própria.
 */

/** O status do título permite compra (pré-venda conta: é uma reserva paga). */
export function isPurchasable(status: BookStatus): boolean {
  return status !== "esgotado";
}

/** Rótulo do botão de compra de um título: pré-venda reserva, o resto compra. */
export function getPurchaseLabel(status: BookStatus): string {
  return status === "pre-venda" ? "Reservar" : "Comprar";
}

/** `sem-livro`: o extra (autógrafo + sketch) está no carrinho sem um exemplar
 * do livro para cada unidade dele — ver `resolveCartLines`. */
export type UnavailableReason = "esgotado" | "sem-produto-wix" | "sem-livro";

/** O que aparece no lugar do botão de compra de um item indisponível. */
export const UNAVAILABLE_LABEL: Record<UnavailableReason, string> = {
  esgotado: "Tiragem esgotada",
  "sem-produto-wix": "Em breve",
  "sem-livro": "Indisponível",
};

export type CartAvailability =
  | { available: true; wixProductId: string }
  | { available: false; unavailableReason: UnavailableReason };

/**
 * Se um item vendável (livro, combo ou upsell) pode ir para o checkout: além
 * do status do título, quando houver, precisa de um produto Wix Stores
 * mapeado (`wixProductId`). Combo não tem status próprio, então omite
 * `status`. União discriminada: o `wixProductId` só existe — e só como
 * `string` — quando `available` é `true`, então quem monta o pedido não
 * precisa de cast.
 */
export function resolveCartAvailability(
  wixProductId: string | undefined,
  status?: BookStatus,
): CartAvailability {
  if (status && !isPurchasable(status)) return { available: false, unavailableReason: "esgotado" };
  if (!wixProductId) return { available: false, unavailableReason: "sem-produto-wix" };
  return { available: true, wixProductId };
}

