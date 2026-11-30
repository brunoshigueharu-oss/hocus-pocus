import { useSyncExternalStore, type RefObject } from "react";

type VideoRef = RefObject<HTMLVideoElement | null>;

function getMountedVideos(refs: readonly VideoRef[]): HTMLVideoElement[] {
  return refs.flatMap((ref) => (ref.current ? [ref.current] : []));
}

function isAnyPlaying(refs: readonly VideoRef[]): boolean {
  return getMountedVideos(refs).some((video) => !video.paused);
}

/**
 * Vídeos empilhados no mesmo quadro que tocam e pausam juntos: frente e
 * verso da capa em destaque, dia e noite da faixa de vídeo. Só um aparece de
 * cada vez, mas todos rodam — trocar de face é só opacidade, sem perder o
 * ponto do loop —, então o controle de pausa vale para a pilha inteira:
 * pausar só o que está à mostra traria um vídeo tocando de volta na troca.
 *
 * `isPlaying` é o estado real dos elementos (`paused`, acompanhado pelos
 * eventos `play`/`pause`), não um palpite inicial: com o autoplay bloqueado
 * (Modo Pouca Energia do iOS) o botão oferece "Reproduzir", e não "Pausar"
 * num vídeo parado. Por ser lido do elemento, cobre também o vídeo com
 * `autoPlay` que começou a tocar antes da hidratação, cujo evento `play` se
 * perdeu.
 *
 * O `subscribe` é refeito a cada render, de propósito: é assim que o vídeo
 * montado depois — o verso da capa, só no primeiro clique — entra na pilha.
 */
export function useVideoStack(refs: readonly VideoRef[]): {
  isPlaying: boolean;
  toggle: () => void;
} {
  const isPlaying = useSyncExternalStore(
    (onChange) => {
      const videos = getMountedVideos(refs);
      for (const video of videos) {
        video.addEventListener("play", onChange);
        video.addEventListener("pause", onChange);
      }
      return () => {
        for (const video of videos) {
          video.removeEventListener("play", onChange);
          video.removeEventListener("pause", onChange);
        }
      };
    },
    () => isAnyPlaying(refs),
    () => false,
  );

  function toggle() {
    // Decide pelo estado dos elementos no clique, não pelo do último render.
    const shouldPlay = !isAnyPlaying(refs);
    for (const video of getMountedVideos(refs)) {
      if (shouldPlay) {
        // Recusa aqui (arquivo que não carrega) só deixa o botão em
        // "Reproduzir": ele mostra o estado real, não o pedido.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  }

  return { isPlaying, toggle };
}
