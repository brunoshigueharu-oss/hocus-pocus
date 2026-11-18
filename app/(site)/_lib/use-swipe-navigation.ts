import { useRef, type MouseEvent, type PointerEvent } from "react";

import { getSwipeStep } from "./get-swipe-step";

type SwipeHandlers = {
  onPointerDown: (event: PointerEvent<HTMLAnchorElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLAnchorElement>) => void;
  onPointerCancel: () => void;
  onClickCapture: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/**
 * Swipe horizontal sobre um link: devolve os handlers para espalhar nele.
 * `onStep` recebe `1` (avançar) ou `-1` (voltar); o clique que encerra um
 * swipe é engolido, para o gesto não navegar para o destino do link.
 */
export function useSwipeNavigation(onStep: (step: -1 | 1) => void, isEnabled: boolean): SwipeHandlers {
  const swipeOrigin = useRef<{ x: number; y: number } | null>(null);
  const hasSwiped = useRef(false);

  // Swipe só para toque/caneta — mouse já tem as setas. Sem
  // `setPointerCapture` de propósito: capturar o ponteiro desvia o "click"
  // do toque para o elemento que capturou, e o Link deixa de navegar (ver
  // `book-gallery.tsx`).
  function handlePointerDown(event: PointerEvent<HTMLAnchorElement>) {
    // Zera para qualquer ponteiro: num aparelho híbrido, um clique de mouse
    // depois de um swipe por toque não pode herdar o bloqueio do swipe.
    hasSwiped.current = false;
    if (event.pointerType === "mouse") return;
    swipeOrigin.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp(event: PointerEvent<HTMLAnchorElement>) {
    const origin = swipeOrigin.current;
    swipeOrigin.current = null;
    if (!origin || !isEnabled) return;

    const step = getSwipeStep(event.clientX - origin.x, event.clientY - origin.y);
    if (step === 0) return;

    hasSwiped.current = true;
    onStep(step);
  }

  function handlePointerCancel() {
    // O navegador assumiu o gesto (scroll vertical da página).
    swipeOrigin.current = null;
  }

  function handleClickCapture(event: MouseEvent<HTMLAnchorElement>) {
    // Swipe de verdade não deve abrir a página do livro. `detail === 0` é
    // clique de teclado (Enter) — nunca vem de um swipe, então não bloqueia.
    if (hasSwiped.current && event.detail > 0) {
      event.preventDefault();
      hasSwiped.current = false;
    }
  }

  return {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onClickCapture: handleClickCapture,
  };
}
