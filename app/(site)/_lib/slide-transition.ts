/** Quanto dura o deslize de um banner para o outro. Quem monta os slides
 * (`useSlideWindow`) usa o número para saber quando o banner que saiu já pode
 * ser desmontado; o vídeo usa a classe. Os dois andam juntos — a classe é
 * literal porque o scanner do Tailwind não enxerga nome montado. */
export const SLIDE_TRANSITION_MS = 600;
export const SLIDE_TRANSITION_CLASS = "duration-[600ms]";

/** Posição do slide, em telas: `0` está em cena, `-1` espera encostado fora
 * pela esquerda e `1` pela direita. Mudar esse número é o que desliza. */
export type SlideOffset = -1 | 0 | 1;
