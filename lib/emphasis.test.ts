import { describe, expect, it } from "vitest";

import { hasBalancedEmphasis, splitEmphasis, stripEmphasis } from "./emphasis";

describe("splitEmphasis", () => {
  it("devolve o texto inteiro quando não há ênfase", () => {
    expect(splitEmphasis("Há algo especial aqui.")).toEqual([
      { text: "Há algo especial aqui.", isEmphasized: false },
    ]);
  });

  it("separa os trechos enfatizados mantendo a ordem", () => {
    expect(splitEmphasis("Lança **19 maldições mortais** sobre **Yanayag**.")).toEqual([
      { text: "Lança ", isEmphasized: false },
      { text: "19 maldições mortais", isEmphasized: true },
      { text: " sobre ", isEmphasized: false },
      { text: "Yanayag", isEmphasized: true },
      { text: ".", isEmphasized: false },
    ]);
  });

  it("não cria trecho vazio quando a ênfase abre ou fecha o texto", () => {
    expect(splitEmphasis("**Abra o livro.**")).toEqual([
      { text: "Abra o livro.", isEmphasized: true },
    ]);
  });
});

describe("hasBalancedEmphasis", () => {
  it.each(["sem ênfase", "**toda**", "um **trecho** e **outro**"])("aceita %j", (text) => {
    expect(hasBalancedEmphasis(text)).toBe(true);
  });

  it.each(["abriu **e não fechou", "um **trecho** e mais **um"])("recusa %j", (text) => {
    expect(hasBalancedEmphasis(text)).toBe(false);
  });
});

describe("stripEmphasis", () => {
  it("tira os marcadores e mantém o texto", () => {
    expect(stripEmphasis("Lança **19 maldições** sobre ele.")).toBe("Lança 19 maldições sobre ele.");
  });
});
