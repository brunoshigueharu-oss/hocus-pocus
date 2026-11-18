// Tipos e identidade das linhas do carrinho. Módulo sem `"use client"` de
// propósito: é usado tanto pelo contexto (client) quanto por
// `cart-catalog.ts`, que roda no servidor.
// Só o tipo: nada aqui pode puxar `lib/data` para o bundle do navegador.
import type { CartAvailability } from "@/lib/data/book-availability";

export type CartItemType = "book" | "combo";

export type CartLine = {
  type: CartItemType;
  slug: string;
  quantity: number;
};

/** `wixProductId` só é `string` (sem `| undefined`) quando `available` é
 * `true` — ver `resolveCartAvailability` em `lib/data/book-availability.ts`,
 * fonte única dessa política pra book e combo. */
export type CartCatalogEntry = { title: string; unitPriceCents: number } & CartAvailability;

/** Itens vendáveis, indexados por `cartLineKey` — ver `buildCartCatalog`. */
export type CartCatalog = Readonly<Record<string, CartCatalogEntry>>;

export type ResolvedCartLine = CartLine & CartCatalogEntry;

/** Identidade de uma linha: o mesmo slug pode existir como livro e como combo. */
export function cartLineKey(type: CartItemType, slug: string): string {
  return `${type}:${slug}`;
}

export function isSameLine(line: CartLine, type: CartItemType, slug: string): boolean {
  return line.type === type && line.slug === slug;
}

export function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    (line.type === "book" || line.type === "combo") &&
    typeof line.slug === "string" &&
    typeof line.quantity === "number" &&
    line.quantity > 0
  );
}
