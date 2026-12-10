import { describe, expect, it } from "vitest";

import { CheckoutItemsUnavailableError } from "@/lib/wix/ecom";

import { describeUnavailableItems } from "./describe-unavailable-items";

const LINES = [
  { wixProductId: "wix-a", title: "Livro A" },
  { wixProductId: "wix-b", title: "Livro B" },
];

describe("describeUnavailableItems", () => {
  it("diz qual item saiu da loja", () => {
    const error = new CheckoutItemsUnavailableError("not-in-catalog", [{ catalogItemId: "wix-b" }]);

    expect(describeUnavailableItems(error, LINES)).toBe(
      "“Livro B” não está mais à venda. Ajuste o carrinho para continuar.",
    );
  });

  it.each([
    [0, "“Livro A” esgotou."],
    [1, "Só resta 1 unidade de “Livro A”."],
    [3, "Só restam 3 unidades de “Livro A”."],
    [undefined, "Não há estoque suficiente de “Livro A”."],
  ])("com %s em estoque, diz: %s", (availableQuantity, sentence) => {
    const error = new CheckoutItemsUnavailableError("insufficient-inventory", [
      { catalogItemId: "wix-a", availableQuantity },
    ]);

    expect(describeUnavailableItems(error, LINES)).toBe(`${sentence} Ajuste o carrinho para continuar.`);
  });

  it("junta num aviso só os itens recusados", () => {
    const error = new CheckoutItemsUnavailableError("insufficient-inventory", [
      { catalogItemId: "wix-a", availableQuantity: 0 },
      { catalogItemId: "wix-b", availableQuantity: 2 },
    ]);

    expect(describeUnavailableItems(error, LINES)).toBe(
      "“Livro A” esgotou. Só restam 2 unidades de “Livro B”. Ajuste o carrinho para continuar.",
    );
  });

  it.each([
    ["não diz quais itens", "not-in-catalog", [], "Um item do carrinho não está mais à venda."],
    [
      "aponta um item que não está entre os enviados",
      "insufficient-inventory",
      [{ catalogItemId: "outro", availableQuantity: 1 }],
      "Não há estoque suficiente para um item do carrinho.",
    ],
  ] as const)("fica no geral quando a Wix %s", (_label, reason, items, sentence) => {
    const error = new CheckoutItemsUnavailableError(reason, items);

    expect(describeUnavailableItems(error, LINES)).toBe(`${sentence} Ajuste o carrinho para continuar.`);
  });
});
