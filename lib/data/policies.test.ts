import { describe, expect, it } from "vitest";

import { listPolicyGaps } from "../policy-text";
import { COMPANY, isCompanyComplete } from "./company";
import {
  ARE_POLICIES_APPROVED,
  isPolicyFact,
  POLICIES,
  POLICY_FACT_LABELS,
  POLICY_FACTS,
  type PolicyFact,
} from "./policies";

const USED_FACTS = new Set(
  POLICIES.flatMap((policy) => policy.body.flatMap(listPolicyGaps)).filter(isPolicyFact),
);

describe("POLICIES", () => {
  it("cobre o que a loja é obrigada a mostrar", () => {
    expect(POLICIES.map((policy) => policy.id)).toEqual([
      "entrega",
      "pre-venda",
      "trocas",
      "pagamento",
      "privacidade",
      "quem-somos",
    ]);
  });

  it("usa todos os dados que pede à editora, cada um com rótulo", () => {
    const facts = Object.keys(POLICY_FACTS) as PolicyFact[];
    expect(facts.filter((fact) => !USED_FACTS.has(fact))).toEqual([]);
    expect(facts.filter((fact) => !POLICY_FACT_LABELS[fact])).toEqual([]);
  });

  it("só é publicada sem lacuna aberta e com a empresa identificada", () => {
    if (!ARE_POLICIES_APPROVED) return;
    expect([...USED_FACTS].filter((fact) => !POLICY_FACTS[fact])).toEqual([]);
    expect(isCompanyComplete(COMPANY)).toBe(true);
  });
});

describe("isCompanyComplete", () => {
  const complete = {
    legalName: "Editora Exemplo Ltda.",
    cnpj: "00.000.000/0000-00",
    address: "Rua Exemplo, 1, São Paulo, SP, 01000-000",
    phone: "(11) 0000-0000",
  };

  it("exige os quatro dados", () => {
    expect(isCompanyComplete(complete)).toBe(true);
    for (const key of Object.keys(complete)) {
      expect(isCompanyComplete({ ...complete, [key]: undefined })).toBe(false);
    }
  });
});
