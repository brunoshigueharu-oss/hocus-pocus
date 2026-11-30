import { useCallback, useEffect, useState } from "react";

import { SLIDE_TRANSITION_MS, type SlideOffset } from "./slide-transition";

/** Sentido do deslize: `1` traz o próximo pela direita (o mesmo movimento do
 * avanço automático), `-1` traz o anterior pela esquerda. */
export type Direction = -1 | 1;

type Transit = { index: number; direction: Direction };

/**
 * A partir de quantos banners os dois vizinhos ficam montados nas bordas.
 * Abaixo disso eles se confundem: com 2 banners os dois vizinhos são o mesmo
 * (e "voltar" entraria pelo lado errado), com 3 o vizinho de um lado vira o
 * do outro a cada troca e atravessa a tela inteira no meio do deslize. Nesses
 * carrosséis curtos toda troca usa o caminho do pulo de bolinha: o banner
 * nasce parado na borda certa e só então desliza.
 */
const MIN_BANNERS_WITH_NEIGHBORS = 4;

/**
 * Máquina de estados do deslize do Hero: qual banner está em cena e quais
 * outros precisam estar montados (e em que borda) para a troca deslizar.
 *
 * `slides` é a janela montada — pares `[índice, posição]`, ordenados por
 * índice. `goTo` troca de banner; `markStarted` avisa que o primeiro vídeo
 * começou a tocar, e só a partir daí os vizinhos são montados.
 */
export function useSlideWindow(total: number): {
  activeIndex: number;
  slides: readonly (readonly [number, SlideOffset])[];
  goTo: (index: number, direction: Direction) => void;
  markStarted: () => void;
} {
  const [activeIndex, setActiveIndex] = useState(0);
  const [entering, setEntering] = useState<Transit | null>(null);
  const [leaving, setLeaving] = useState<Transit | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const keepsNeighborsMounted = hasStarted && total >= MIN_BANNERS_WITH_NEIGHBORS;

  const goTo = useCallback(
    (index: number, direction: Direction) => {
      const target = (index + total) % total;
      if (target === activeIndex) return;

      // O banner vizinho já está montado encostado na borda: trocar quem é o
      // ativo basta, porque os dois mudam de posição e o CSS faz o deslize.
      const isNeighbor =
        target === (activeIndex + 1) % total || target === (activeIndex - 1 + total) % total;
      if (isNeighbor && keepsNeighborsMounted) {
        setActiveIndex(target);
        return;
      }

      // Pulo de bolinha (ou sem vizinhos montados — antes de o primeiro vídeo
      // rodar, ou num carrossel curto): o destino nasce parado na borda e só
      // vira o ativo no frame seguinte — senão apareceria direto no lugar, sem
      // deslize nenhum, porque não existiria posição anterior para animar.
      setEntering({ index: target, direction });
    },
    [activeIndex, keepsNeighborsMounted, total]
  );

  useEffect(() => {
    if (!entering) return;

    // Dois frames: o primeiro pinta o banner novo na borda, o segundo o põe
    // em cena. Um só não bastaria — o navegador ainda não teria desenhado a
    // posição de partida.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        setLeaving({ index: activeIndex, direction: entering.direction });
        setActiveIndex(entering.index);
        setEntering(null);
      });
    });

    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [activeIndex, entering]);

  // Quem saiu num pulo de bolinha não é vizinho de ninguém, então só continua
  // montado enquanto desliza para fora.
  useEffect(() => {
    if (!leaving) return;

    const timer = window.setTimeout(() => setLeaving(null), SLIDE_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // Janela de slides montados: o da vez em cena e os dois vizinhos, parados
  // nas bordas e já carregados, para o deslize nunca começar num quadro
  // preto. Map por índice para um banner não entrar duas vezes num carrossel
  // curto, e ordenado por índice para os <video> não trocarem de lugar no
  // DOM entre renders — mover um vídeo no DOM o faz pausar em alguns
  // navegadores.
  const slideOffsets = new Map<number, SlideOffset>();
  if (keepsNeighborsMounted) {
    slideOffsets.set((activeIndex - 1 + total) % total, -1);
    slideOffsets.set((activeIndex + 1) % total, 1);
  }
  if (leaving) slideOffsets.set(leaving.index, leaving.direction === 1 ? -1 : 1);
  slideOffsets.set(activeIndex, 0);
  if (entering) slideOffsets.set(entering.index, entering.direction);

  return {
    activeIndex,
    slides: [...slideOffsets].sort(([a], [b]) => a - b),
    goTo,
    markStarted: useCallback(() => setHasStarted(true), []),
  };
}
