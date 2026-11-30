"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";

import type { CoverVideo } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

import { getCoverMediaClassName } from "./cover-frame";
import { useRestFrame } from "./use-rest-frame";

// Frame mínimo (não 0) para o navegador decodificar e exibir uma imagem de
// repouso em vez de um retângulo preto enquanto o vídeo não toca.
const REST_FRAME_TIME = 0.01;

/** Métodos para iniciar/parar a capa no hover.
 *
 *  A capa nunca decide sozinha quando tocar: quem a envolve (o card) é quem
 *  detecta o hover e chama isso. Não dá pra deixar o vídeo escutar
 *  mouseenter/mouseleave no seu quadro — no card com link esticado
 *  (`after:inset-0`, ver components/book-card.tsx) esse link fica por cima do
 *  vídeo na pilha de empilhamento e o quadro nunca chegaria a receber o
 *  evento. */
export type HoverCoverVideoHandle = {
  play: () => void;
  pause: () => void;
};

type HoverCoverVideoProps = {
  video: CoverVideo;
  ref?: Ref<HoverCoverVideoHandle>;
};

/**
 * Capa de miniatura (catálogo, relacionados, estante): parada num frame de
 * repouso, toca só enquanto o card está sob o mouse ou com foco — dezenas de
 * capas em autoplay simultâneo é o que deixava essas páginas pesadas.
 *
 * O Safari deixa em branco o vídeo pausado depois de ter tocado (o quadro de
 * repouso do carregamento ele mostra; o de depois do `pause()`, não). Então
 * quem segura a imagem da capa parada não é o `<video>`: o quadro em que o
 * mouse saiu é copiado para um `<canvas>` por cima dele — ANTES do
 * `pause()` —, que some de novo quando o vídeo volta a tocar de fato
 * (`onPlaying`). Os dois moram na camada de zoom estável de `CoverFrame`.
 */
export function HoverCoverVideo({ video, ref }: HoverCoverVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frozenFrameRef = useRef<HTMLCanvasElement>(null);
  const [isFrozen, setIsFrozen] = useState(false);
  const handleLoadedMetadata = useRestFrame(videoRef, REST_FRAME_TIME);

  // Copia o quadro atual para o canvas. Sem dimensões o vídeo ainda não tem
  // quadro decodificado, e não há o que copiar.
  function freezeFrame(current: HTMLVideoElement) {
    const canvas = frozenFrameRef.current;
    if (!canvas || current.videoWidth === 0) return;
    canvas.width = current.videoWidth;
    canvas.height = current.videoHeight;
    canvas.getContext("2d")?.drawImage(current, 0, 0);
    setIsFrozen(true);
  }

  useImperativeHandle(ref, () => ({
    play: () => {
      // `play()` rejeita quando o mouse sai antes de o vídeo começar (o
      // `pause()` abaixo interrompe o pedido). Nada a fazer: é o esperado.
      videoRef.current?.play().catch(() => {});
    },
    // Só pausa — sem voltar ao frame de repouso. Resetar aqui fazia a capa
    // "recomeçar" a cada hover, denunciando que é um vídeo; o efeito 3D
    // pretendido é a capa congelar exatamente onde o mouse saiu.
    pause: () => {
      const current = videoRef.current;
      if (!current) return;
      freezeFrame(current);
      current.pause();
    },
  }));

  const mediaClassName = getCoverMediaClassName(video);

  return (
    <>
      <video
        ref={videoRef}
        aria-hidden="true"
        className={mediaClassName}
        src={video.src}
        loop
        muted
        playsInline
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onPlaying={() => setIsFrozen(false)}
      />
      <canvas
        ref={frozenFrameRef}
        aria-hidden="true"
        className={cn(mediaClassName, !isFrozen && "invisible")}
      />
    </>
  );
}
