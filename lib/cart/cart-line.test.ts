import { describe, expect, it } from "vitest";

import {
  addToCartLines,
  parseCartLines,
  resolveCartLines,
  restoreToCartLines,
  type CartCatalog,
} from "./cart-line";

const book = { type: "book", slug: "a", quantity: 2 };
const combo = { type: "combo", slug: "b", quantity: 1 };

describe("parseCartLines", () => {
  it("mantém as linhas válidas, na ordem", () => {
    expect(parseCartLines([book, combo])).toEqual([book, combo]);
  });

  it("deixa de fora o que não é uma linha, sem derrubar as demais", () => {
    const invalid = [
      null,
      "book",
      { type: "livro", slug: "a", quantity: 1 },
      { type: "book", slug: 7, quantity: 1 },
      { type: "book", slug: "a", quantity: "2" },
      { type: "book", slug: "a" },
    ];

    expect(parseCartLines([...invalid, book])).toEqual([book]);
  });

  it("recusa quantidade que a Wix não aceitaria: zero, negativa, quebrada ou inexata", () => {
    for (const quantity of [0, -1, 1.5, 1000, 999_999_999_999_999, 1e21]) {
      expect(parseCartLines([{ ...book, quantity }])).toEqual([]);
    }
  });

  it("devolve lista vazia quando o que foi lido não é uma lista", () => {
    expect(parseCartLines({ lines: [book] })).toEqual([]);
    expect(parseCartLines(null)).toEqual([]);
  });
});

const upsell = { type: "upsell", slug: "a", quantity: 1 } as const;

describe("addToCartLines", () => {
  it("soma na linha que já existe e cria a que não existe", () => {
    expect(addToCartLines([{ type: "book", slug: "a", quantity: 2 }], "book", "a", 1)).toEqual([
      { type: "book", slug: "a", quantity: 3 },
    ]);
    expect(addToCartLines([], "combo", "b", 2)).toEqual([{ type: "combo", slug: "b", quantity: 2 }]);
  });

  it("para de somar no teto de quantidade por item", () => {
    expect(addToCartLines([{ type: "book", slug: "a", quantity: 998 }], "book", "a", 5)).toEqual([
      { type: "book", slug: "a", quantity: 999 },
    ]);
  });

  it("leva o livro junto quando o extra entra num carrinho sem ele", () => {
    expect(addToCartLines([], "upsell", "a", 1)).toEqual([{ type: "book", slug: "a", quantity: 1 }, upsell]);
  });

  it("não mexe no livro que já está no carrinho", () => {
    const lines = [{ type: "book", slug: "a", quantity: 1 } as const];

    const withUpsell = addToCartLines(lines, "upsell", "a", 1);
    expect(withUpsell).toEqual([...lines, upsell]);
    // Um segundo extra não compra um segundo livro por conta própria.
    expect(addToCartLines(withUpsell, "upsell", "a", 1)).toEqual([...lines, { ...upsell, quantity: 2 }]);
  });

  it("não confunde o livro com um combo de mesmo slug", () => {
    expect(addToCartLines([{ type: "combo", slug: "a", quantity: 1 }], "upsell", "a", 1)).toEqual([
      { type: "combo", slug: "a", quantity: 1 },
      { type: "book", slug: "a", quantity: 1 },
      upsell,
    ]);
  });
});

describe("restoreToCartLines", () => {
  it("devolve o extra sem trazer o livro junto", () => {
    expect(restoreToCartLines([], "upsell", "a", 1)).toEqual([{ type: "upsell", slug: "a", quantity: 1 }]);
  });

  it("desfazer extra e livro, nessa ordem, não deixa o livro em dobro", () => {
    const afterUpsell = restoreToCartLines([], "upsell", "a", 1);
    expect(restoreToCartLines(afterUpsell, "book", "a", 1)).toEqual([
      { type: "upsell", slug: "a", quantity: 1 },
      { type: "book", slug: "a", quantity: 1 },
    ]);
  });

  it("soma na linha que já existe, até o teto", () => {
    expect(restoreToCartLines([{ type: "book", slug: "a", quantity: 998 }], "book", "a", 5)).toEqual([
      { type: "book", slug: "a", quantity: 999 },
    ]);
  });
});

describe("resolveCartLines", () => {
  const catalog: CartCatalog = {
    "book:a": { title: "Livro A", unitPriceCents: 10000, available: true, wixProductId: "wix-a" },
    "upsell:a": { title: "Assinatura + Sketch: Livro A", unitPriceCents: 4999, available: true, wixProductId: "wix-extra" },
    "upsell:b": { title: "Assinatura + Sketch: Livro B", unitPriceCents: 4999, available: false, unavailableReason: "sem-produto-wix" },
  };

  it("junta título, preço e produto da Wix, e some com o que saiu do catálogo", () => {
    expect(
      resolveCartLines(
        [
          { type: "book", slug: "a", quantity: 1 },
          { type: "book", slug: "fora-do-catalogo", quantity: 1 },
        ],
        catalog,
      ),
    ).toEqual([{ type: "book", slug: "a", quantity: 1, ...catalog["book:a"] }]);
  });

  it("vende o extra quando há um exemplar do livro para cada unidade dele", () => {
    const [, resolved] = resolveCartLines([{ type: "book", slug: "a", quantity: 2 }, { ...upsell, quantity: 2 }], catalog);

    expect(resolved).toMatchObject({ available: true, wixProductId: "wix-extra", unitPriceCents: 4999 });
  });

  it("segura o extra sem o livro, ou com mais extras do que exemplares", () => {
    const alone = resolveCartLines([upsell], catalog);
    expect(alone).toEqual([
      { ...upsell, title: "Assinatura + Sketch: Livro A", unitPriceCents: 4999, available: false, unavailableReason: "sem-livro" },
    ]);

    const [, tooMany] = resolveCartLines([{ type: "book", slug: "a", quantity: 1 }, { ...upsell, quantity: 2 }], catalog);
    expect(tooMany).toMatchObject({ available: false, unavailableReason: "sem-livro" });
  });

  it("mantém o motivo do catálogo quando o extra já não podia ser vendido", () => {
    expect(resolveCartLines([{ type: "upsell", slug: "b", quantity: 1 }], catalog)).toMatchObject([
      { available: false, unavailableReason: "sem-produto-wix" },
    ]);
  });
});
