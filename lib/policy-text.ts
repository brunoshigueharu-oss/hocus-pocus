/**
 * Lacunas nos textos de `lib/data/policies.ts`: `{{chave}}` marca um dado que a
 * editora informa (CNPJ, prazo de postagem...). O dado vive num lugar só e o
 * texto da política não precisa ser reescrito quando ele chega ou muda.
 */
const GAP = /\{\{(\w+)\}\}/;

export type PolicyTextPart = { kind: "text"; text: string } | { kind: "gap"; key: string };

/** Os trechos do texto, na ordem, cada um literal ou uma lacuna. */
export function splitPolicyText(text: string): PolicyTextPart[] {
  return text
    .split(new RegExp(GAP, "g"))
    .map((part, index): PolicyTextPart =>
      index % 2 === 1 ? { kind: "gap", key: part } : { kind: "text", text: part },
    )
    .filter((part) => part.kind === "gap" || part.text !== "");
}

/** As chaves das lacunas do texto. */
export function listPolicyGaps(text: string): string[] {
  return splitPolicyText(text).flatMap((part) => (part.kind === "gap" ? [part.key] : []));
}
