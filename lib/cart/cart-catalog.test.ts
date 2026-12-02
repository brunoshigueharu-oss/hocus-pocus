import { describe, expect, it } from "vitest";

import { BOOKS } from "@/lib/data/books";

import { buildCartCatalog } from "./cart-catalog";

describe("buildCartCatalog", () => {
  const catalog = buildCartCatalog();

  it("tem uma entrada de extra para cada livro que o oferece, com o preço do extra", () => {
    const booksWithUpsell = BOOKS.filter((book) => book.upsell);
    expect(booksWithUpsell.length).toBeGreaterThan(0);

    for (const book of booksWithUpsell) {
      expect(catalog[`upsell:${book.slug}`]).toMatchObject({
        title: `Assinatura + Sketch: ${book.title}`,
        unitPriceCents: book.upsell!.price.amount,
      });
    }
  });

  it("só vende o extra de livro à venda e com produto próprio na Wix", () => {
    for (const book of BOOKS.filter((candidate) => candidate.upsell)) {
      const entry = catalog[`upsell:${book.slug}`];
      const canSell = book.status !== "esgotado" && book.upsell!.wixProductId !== undefined;

      expect(entry.available).toBe(canSell);
      // O extra nunca aponta para o produto do próprio livro.
      if (entry.available) expect(entry.wixProductId).not.toBe(book.wixProductId);
    }
  });
});
