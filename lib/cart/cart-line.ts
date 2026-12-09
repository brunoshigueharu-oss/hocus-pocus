// Tipos e identidade das linhas do carrinho. Módulo sem `"use client"` de
// propósito: é usado tanto pelo contexto (client) quanto por
// `cart-catalog.ts`, que roda no servidor.
import { z } from "zod";

// Só o tipo: nada aqui pode puxar `lib/data` para o bundle do navegador.
import type { CartAvailability } from "@/lib/data/book-availability";

/** Maior quantidade de um mesmo item no carrinho. É um teto contra engano de
 * digitação (o campo grava a cada tecla), não uma regra de estoque: quem
 * confere o estoque é a Wix, no checkout. */
export const MAX_LINE_QUANTITY = 999;

/** Linha do carrinho como fica gravada no navegador. A quantidade é um
 * inteiro de 1 a `MAX_LINE_QUANTITY`: a Wix recusa o carrinho inteiro por
 * causa de uma linha com "1,5" ou com um número absurdo. */
const cartLineSchema = z.object({
  // `upsell`: o extra de um livro (autógrafo + sketch); o `slug` é o do livro.
  type: z.enum(["book", "combo", "upsell"]),
  slug: z.string(),
  quantity: z.int().positive().max(MAX_LINE_QUANTITY),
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

/**
 * As linhas depois de somar `quantity` de um item: na linha que já existe
 * (inclusive a criada em outra aba), até `MAX_LINE_QUANTITY`, ou numa nova.
 *
 * O extra acompanha o livro: se o livro ainda não está no carrinho, entra
 * junto, antes dele. Com o livro já lá, a linha do livro não é tocada — quem
 * pedir mais extras do que exemplares vê o aviso em `resolveCartLines`, em vez
 * de ganhar um segundo livro sem ter pedido.
 */
export function addToCartLines(
  lines: readonly CartLine[],
  type: CartItemType,
  slug: string,
  quantity: number,
): CartLine[] {
  const isNewUpsellMissingItsBook =
    type === "upsell" &&
    !lines.some((line) => isSameLine(line, "upsell", slug)) &&
    !lines.some((line) => isSameLine(line, "book", slug));
  return restoreToCartLines(
    isNewUpsellMissingItsBook ? [...lines, { type: "book", slug, quantity }] : lines,
    type,
    slug,
    quantity,
  );
}

/**
 * As linhas depois de devolver `quantity` de um item que saiu do carrinho
 * ("desfazer"): soma na linha que já existe, até `MAX_LINE_QUANTITY`, ou numa
 * nova — e só. Diferente de `addToCartLines`, o extra não traz o livro junto:
 * quem removeu os dois tem um "desfazer" para cada, e trazer o livro aqui o
 * deixaria em dobro quando a remoção dele também fosse desfeita.
 */
export function restoreToCartLines(
  lines: readonly CartLine[],
  type: CartItemType,
  slug: string,
  quantity: number,
): CartLine[] {
  if (!lines.some((line) => isSameLine(line, type, slug))) {
    return [...lines, { type, slug, quantity }];
  }
  return lines.map((line) =>
    isSameLine(line, type, slug)
      ? { ...line, quantity: Math.min(line.quantity + quantity, MAX_LINE_QUANTITY) }
      : line,
  );
}

/**
 * As linhas com título, preço e disponibilidade do catálogo. Linha cujo item
 * saiu do catálogo some da lista.
 *
 * O extra é um por exemplar: sem o livro no carrinho, ou com mais extras do
 * que exemplares dele, a linha fica indisponível (`sem-livro`) e o pedido só
 * anda depois de ajustada.
 */
export function resolveCartLines(lines: readonly CartLine[], catalog: CartCatalog): ResolvedCartLine[] {
  return lines.flatMap((line): ResolvedCartLine[] => {
    const entry = catalog[cartLineKey(line.type, line.slug)];
    if (!entry) return [];

    const hasBookForEachUnit =
      line.type !== "upsell" ||
      lines.some((other) => isSameLine(other, "book", line.slug) && other.quantity >= line.quantity);
    if (entry.available && !hasBookForEachUnit) {
      const { title, unitPriceCents } = entry;
      return [{ ...line, title, unitPriceCents, available: false, unavailableReason: "sem-livro" }];
    }
    return [{ ...line, ...entry }];
  });
}

/** As linhas válidas de uma lista lida do storage. O que não for uma linha
 * (registro corrompido, formato de uma versão antiga do site) fica de fora,
 * sem derrubar as demais. */
export function parseCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => cartLineSchema.safeParse(item).data ?? []);
}
