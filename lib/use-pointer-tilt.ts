import { useEffect, type RefObject } from "react";

import { REDUCED_MOTION_QUERY } from "./motion";

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

export type Pointer = { x: number; y: number };

type PointerTiltOptions = {
  /** Inclinação máxima, em graus, com o cursor na borda da janela. */
  maxDegrees: number;
  /**
   * De onde o cursor é medido: `window` usa o centro da janela (várias peças
   * na tela inclinam juntas, como um plano só); `element` usa o centro do
   * próprio elemento (ele "olha" para o cursor).
   */
  origin?: "window" | "element";
  /**
   * Avisado a cada quadro com a posição do cursor na janela, e com `null`
   * quando ele sai dela. Precisa ser estável (`useCallback`).
   */
  onPointer?: (pointer: Pointer | null) => void;
};

function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

/**
 * Inclinação 3D que segue o cursor em qualquer ponto da página — não só em
 * cima do elemento. O hook só escreve `--tilt-x`/`--tilt-y` (em graus) no
 * elemento; quem aplica o `transform` é a classe dele, lendo as variáveis
 * (que são herdadas — um contêiner pode inclinar vários filhos de uma vez).
 * Ao sair da janela, as duas voltam a zero.
 *
 * Escreve direto no estilo, sem `useState`, pra não re-renderizar a cada
 * pixel de movimento, e no máximo uma vez por quadro (`requestAnimationFrame`).
 *
 * Desligado sem mouse fino (em tela de toque o `mousemove` sintético de um
 * toque deixaria a peça torta) e com `prefers-reduced-motion`.
 */
export function usePointerTilt(
  ref: RefObject<HTMLElement | null>,
  { maxDegrees, origin = "window", onPointer }: PointerTiltOptions,
): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const isInteractive =
      window.matchMedia(FINE_POINTER_QUERY).matches &&
      !window.matchMedia(REDUCED_MOTION_QUERY).matches;
    if (!isInteractive) return;

    let frameId = 0;

    function setTilt(x: number, y: number) {
      element!.style.setProperty("--tilt-x", `${x.toFixed(2)}deg`);
      element!.style.setProperty("--tilt-y", `${y.toFixed(2)}deg`);
    }

    function update(pointer: Pointer) {
      frameId = 0;
      // Quem ouve lê layout (ex.: a caixa da peça) — antes de o tilt ser
      // escrito, pra não forçar recálculo de estilo.
      onPointer?.(pointer);

      let centerX = window.innerWidth / 2;
      let centerY = window.innerHeight / 2;
      if (origin === "element") {
        const box = element!.getBoundingClientRect();
        centerX = box.left + box.width / 2;
        centerY = box.top + box.height / 2;
      }
      const nx = clampUnit((pointer.x - centerX) / (window.innerWidth / 2));
      const ny = clampUnit((pointer.y - centerY) / (window.innerHeight / 2));
      setTilt(-ny * maxDegrees, nx * maxDegrees);
    }

    function handleMouseMove(event: MouseEvent) {
      if (frameId !== 0) return;
      const pointer = { x: event.clientX, y: event.clientY };
      frameId = requestAnimationFrame(() => update(pointer));
    }

    // `mouseleave` não borbulha e seu comportamento em `document` é
    // inconsistente entre navegadores para detectar "mouse saiu da janela".
    // `mouseout` borbulha até a raiz; checar `relatedTarget === null` filtra
    // só a transição para fora da viewport.
    function handleMouseOut(event: MouseEvent) {
      if (event.relatedTarget) return;
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      setTilt(0, 0);
      onPointer?.(null);
    }

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.documentElement.addEventListener("mouseout", handleMouseOut);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", handleMouseMove);
      document.documentElement.removeEventListener("mouseout", handleMouseOut);
    };
  }, [ref, maxDegrees, origin, onPointer]);
}
