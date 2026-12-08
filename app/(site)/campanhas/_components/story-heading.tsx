import type { ReactNode } from "react";

/**
 * Título de um trecho do texto da campanha. Vem um degrau abaixo do H2 de seção
 * do site, no mesmo corpo da ficha técnica: os H2 das páginas de livro são
 * nomes curtos ("O Livro", "Sobre o Autor"), e os da editora são frases
 * inteiras — no tamanho cheio, em meia página, tomavam três linhas e pesavam
 * mais que o texto que apresentam.
 */
export function StoryHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-balance font-display text-xl text-foreground sm:text-2xl">{children}</h2>
  );
}
