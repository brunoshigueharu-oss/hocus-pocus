import { useEffect, useEffectEvent, type RefObject } from "react";

/**
 * `play()` interrompido por um `pause()` (ou por um novo `load()`) antes de
 * começar: é a troca de estado que o próprio site pediu, não uma falha.
 */
function isInterruption(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * Toca o vídeo de `ref` enquanto `shouldPlay` e pausa quando deixa de ser —
 * o "toca se X, senão pausa" do banner da Home, do rodízio de faixas dos
 * combos e da `LazyVideo`.
 *
 * Todo `play()` daqui tem destino para a rejeição: o vídeo é decorativo, e o
 * navegador recusa tocar em casos normais (autoplay bloqueado pelo Modo
 * Pouca Energia do iOS, arquivo que não carrega). Quem precisa reagir a
 * isso — o carrossel de combos não pode ficar esperando o fim de uma faixa
 * que nunca começou — passa `onPlayFailed`. A interrupção por `pause()` não
 * conta como falha.
 */
export function usePlayback(
  ref: RefObject<HTMLVideoElement | null>,
  shouldPlay: boolean,
  onPlayFailed?: () => void,
): void {
  const handleRejection = useEffectEvent((error: unknown) => {
    if (!isInterruption(error)) onPlayFailed?.();
  });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    if (shouldPlay) {
      video.play().catch((error: unknown) => handleRejection(error));
    } else {
      video.pause();
    }
  }, [ref, shouldPlay]);
}
