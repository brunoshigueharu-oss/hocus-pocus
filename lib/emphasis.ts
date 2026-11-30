/**
 * Ênfase nos textos de `lib/data`: o trecho entre `**` é o que a editora
 * mandou em negrito. Quem desenha é `components/emphasized-text.tsx`; quem
 * precisa do texto puro (meta description) usa `stripEmphasis`.
 *
 * É só isso de propósito — não é Markdown. O schema recusa marcador sem par
 * (`hasBalancedEmphasis`), então um `**` esquecido derruba o build em vez de
 * aparecer como asterisco na página.
 */
const MARKER = "**";

export type EmphasisPart = { text: string; isEmphasized: boolean };

/** Os trechos do texto, na ordem, cada um normal ou enfatizado. */
export function splitEmphasis(text: string): EmphasisPart[] {
  return text
    .split(MARKER)
    .map((part, index) => ({ text: part, isEmphasized: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

/** Todo `**` aberto foi fechado. */
export function hasBalancedEmphasis(text: string): boolean {
  return text.split(MARKER).length % 2 === 1;
}

/** O texto sem os marcadores, para onde não há formatação. */
export function stripEmphasis(text: string): string {
  return text.replaceAll(MARKER, "");
}
