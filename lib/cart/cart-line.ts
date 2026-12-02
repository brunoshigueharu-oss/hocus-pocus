// Tipos e identidade das linhas do carrinho. Módulo sem `"use client"` de
// propósito: é usado tanto pelo contexto (client) quanto por
// `cart-catalog.ts`, que roda no servidor.
// Só o tipo: nada aqui pode puxar `lib/data` para o bundle do navegador.
import { z } from "zod";

import type { CartAvailability } from "@/lib/data/book-availability";

/** Linha do carrinho como fica gravada no navegador. A quantidade é um
 * inteiro positivo: a Wix recusa o carrinho inteiro por causa de uma linha
 * com "1,5" ou com um número grande demais para ser exato. */
const cartLineSchema = z.object({
  type: z.enum(["book", "combo"]),
  slug: z.string(),
  quantity: z.int().positive(),
});

export type CartLine = z.infer<typeof cartLineSchema>;
export type CartItemType = CartLine["type"];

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

/** As linhas válidas de uma lista lida do storage. O que não for uma linha
 * (registro corrompido, formato de uma versão antiga do site) fica de fora,
 * sem derrubar as demais. */
export function parseCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => cartLineSchema.safeParse(item).data ?? []);
}
