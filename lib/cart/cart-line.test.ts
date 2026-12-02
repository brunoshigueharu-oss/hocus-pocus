import { describe, expect, it } from "vitest";

import { parseCartLines } from "./cart-line";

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
    for (const quantity of [0, -1, 1.5, 1e21, Number.MAX_SAFE_INTEGER + 2]) {
      expect(parseCartLines([{ ...book, quantity }])).toEqual([]);
    }
  });

  it("devolve lista vazia quando o que foi lido não é uma lista", () => {
    expect(parseCartLines({ lines: [book] })).toEqual([]);
    expect(parseCartLines(null)).toEqual([]);
  });
});
