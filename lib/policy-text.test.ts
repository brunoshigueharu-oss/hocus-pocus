import { describe, expect, it } from "vitest";

import { listPolicyGaps, splitPolicyText } from "./policy-text";

describe("splitPolicyText", () => {
  it("separa o texto das lacunas, na ordem", () => {
    expect(splitPolicyText("Escreva para {{email}} até {{refundTime}}.")).toEqual([
      { kind: "text", text: "Escreva para " },
      { kind: "gap", key: "email" },
      { kind: "text", text: " até " },
      { kind: "gap", key: "refundTime" },
      { kind: "text", text: "." },
    ]);
  });

  it("não cria trecho vazio quando a lacuna abre ou fecha o texto", () => {
    expect(splitPolicyText("{{legalName}}")).toEqual([{ kind: "gap", key: "legalName" }]);
  });

  it("devolve o texto inteiro quando não há lacuna", () => {
    expect(splitPolicyText("Sem lacuna.")).toEqual([{ kind: "text", text: "Sem lacuna." }]);
  });
});

describe("listPolicyGaps", () => {
  it("lista as chaves, inclusive repetidas", () => {
    expect(listPolicyGaps("{{cnpj}} {{email}} {{cnpj}}")).toEqual(["cnpj", "email", "cnpj"]);
  });
});
