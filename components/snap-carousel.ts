"use client";

import { useCallback, useSyncExternalStore } from "react";

import type { CarouselApi } from "@/components/ui/carousel";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";

type CarouselOptions = NonNullable<Parameters<NonNullable<CarouselApi>["reInit"]>[0]>;

/** Tween do embla — não é milissegundo, é a constante da simulação de atração
 * (25 é o padrão, a faixa útil vai de 20 a 60). Um fio mais lento que o
 * padrão para o encaixe não ficar seco. */
const SNAP_DURATION = 30;

/**
 * Opções do carrossel infinito com encaixe — a prateleira da Home e a
 * galeria de páginas da campanha.
 *
 * `loop` faz a fileira dar a volta e as duas setas já nascem ativas. Só é
 * ligado com mais de um slide porque o embla desliga o loop sozinho (e avisa
 * no console) quando os slides não enchem o viewport.
 *
 * Com snap (sem `dragFree`): todo gesto e toda seta terminam alinhados num
 * slide, que é o que as bolinhas precisam para ter um índice estável.
 *
 * `skipSnaps: true` é o que tira o puxão de volta no fim de cada gesto. O
 * embla só atualiza o índice selecionado quando um scroll termina, nunca
 * durante o arrasto. Com `skipSnaps` no default (`false`), ao soltar um gesto
 * vigoroso ele manda o trilho para um slide adiante **do índice de onde o
 * gesto começou**, e não para onde o gesto levou a fileira — que, num swipe
 * de trackpad, já são dois ou três slides adiante. O trilho ia com o dedo e
 * voltava quase tudo. Com `skipSnaps: true` o destino passa a ser calculado a
 * partir da posição alcançada, então a fileira só acomoda até o slide mais
 * próximo, sem nunca voltar.
 *
 * Com `prefers-reduced-motion` a duração cai para zero: setas, teclado e
 * bolinhas trocam de slide sem animar, sem que cada chamada precise pedir o
 * salto.
 */
export function getSnapLoopOptions(slideCount: number): CarouselOptions {
  return {
    loop: slideCount > 1,
    align: "start",
    skipSnaps: true,
    duration: SNAP_DURATION,
    breakpoints: { [REDUCED_MOTION_QUERY]: { duration: 0 } },
  };
}

/**
 * Índice do slide selecionado de um carrossel embla, sempre em dia — inclusive
 * na montagem (o embla não emite "select" ao inicializar) e depois de um
 * `reInit`.
 */
export function useCarouselSelectedIndex(api: CarouselApi): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );

  return useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? 0,
    () => 0,
  );
}

/**
 * Quantas posições de parada o carrossel tem — com `containScroll`, menos que
 * o número de slides quando vários cabem de uma vez. É a contagem certa para
 * as bolinhas: uma por posição alcançável.
 */
export function useCarouselSnapCount(api: CarouselApi): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("reInit", onChange);
      return () => {
        api.off("reInit", onChange);
      };
    },
    [api],
  );

  return useSyncExternalStore(
    subscribe,
    () => api?.scrollSnapList().length ?? 0,
    () => 0,
  );
}
