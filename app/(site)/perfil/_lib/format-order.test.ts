import { describe, expect, it } from "vitest";

import { formatOrderDate, formatOrderTotal } from "./format-order";

/** O Intl separa "R$" do valor com espaço não separável. */
const withPlainSpaces = (text: string) => text.replace(/ /g, " ");

describe("formatOrderDate", () => {
  it("escreve a data por extenso em português", () => {
    expect(formatOrderDate("2026-12-01T15:04:05.000Z")).toBe("1 de dezembro de 2026");
  });

  it("usa o horário de Brasília, seja qual for o fuso do aparelho", () => {
    // 02:30 em UTC ainda é 23:30 do dia anterior em Brasília.
    expect(formatOrderDate("2026-12-01T02:30:00.000Z")).toBe("30 de novembro de 2026");
  });

  it("data inválida vira texto vazio", () => {
    expect(formatOrderDate("ontem")).toBe("");
  });
});

describe("formatOrderTotal", () => {
  it("formata o total decimal da Wix em reais", () => {
    expect(withPlainSpaces(formatOrderTotal({ amount: "254.88", currency: "BRL" }))).toBe("R$ 254,88");
    expect(withPlainSpaces(formatOrderTotal({ amount: "1234.5", currency: "BRL" }))).toBe("R$ 1.234,50");
  });

  it("valor que não é número vira travessão", () => {
    expect(formatOrderTotal({ amount: "abc", currency: "BRL" })).toBe("—");
  });
});
