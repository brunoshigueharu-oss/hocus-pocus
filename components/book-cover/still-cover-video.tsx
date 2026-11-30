"use client";

import { useRef } from "react";

import type { CoverVideo } from "@/lib/data/schemas";

import { getCoverMediaClassName } from "./cover-frame";
import { useRestFrame } from "./use-rest-frame";

// O ponto do giro em que o livro encara a câmera de frente, com a capa
// inteira legível. Vale para todas as faixas de capa — todas saem do mesmo
// render de 200 frames a 24 fps (ver a skill `preparar-video-capa`), cuja
// pose frontal é o frame 53 (≈ 2,2 s). Os arquivos têm keyframe a cada
// 0,5 s, então o seek até aqui decodifica só os poucos frames depois de 2 s.
const FRONT_FRAME_TIME = 2.22;

/**
 * Capa congelada no frame frontal, que nunca toca: onde a capa é só
 * referência visual de um item numa lista (o que vem no kit, nos combos).
 */
export function StillCoverVideo({ video }: { video: CoverVideo }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handleLoadedMetadata = useRestFrame(videoRef, FRONT_FRAME_TIME);

  return (
    <video
      ref={videoRef}
      aria-hidden="true"
      className={getCoverMediaClassName(video)}
      src={video.src}
      muted
      playsInline
      preload="metadata"
      onLoadedMetadata={handleLoadedMetadata}
    />
  );
}
