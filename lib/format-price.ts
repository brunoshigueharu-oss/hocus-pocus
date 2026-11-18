/**
 * Formatação de preço isomórfica (server e client): moeda em pt-BR não
 * depende de fuso nem do locale do navegador, então — ao contrário das datas
 * de `lib/format.ts`, que é `server-only` — pode rodar em Client Component.
 */

const priceFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Recebe centavos (ver `price.amount` no schema). */
export function formatPrice(amountInCents: number): string {
  return priceFormatter.format(amountInCents / 100);
}
