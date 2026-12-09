"use client";

import { useEffect, useRef } from "react";

import type { HomeBanner } from "@/lib/data/schemas";
import {
  HEVC_VIDEO_TYPE,
  MOBILE_BANNER_MEDIA,
  useBannerSourceSync,
} from "@/lib/use-banner-video-source";
import { usePlayback } from "@/lib/use-playback";
import { cn } from "@/lib/utils";
import { SLIDE_TRANSITION_CLASS, type SlideOffset } from "../_lib/slide-transition";

const OFFSET_CLASS: Record<SlideOffset, string> = {
  [-1]: "-translate-x-full",
  0: "translate-x-0",
  1: "translate-x-full",
};

type HeroBannerVideoProps = {
  banner: HomeBanner;
  offset: SlideOffset;
  isActive: boolean;
  onPlaying?: () => void;
};

/**
 * Um slide do carrossel da Home: o vídeo do banner ocupando o quadro inteiro,
 * deslocado na horizontal pelo `offset`. Só o slide em cena toca — os
 * vizinhos ficam montados e pausados fora da tela, já carregados, para a
 * troca não começar num retângulo preto.
 */
export function HeroBannerVideo({ banner, offset, isActive, onPlaying }: HeroBannerVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // A escolha da fonte é refeita no navegador: ver `useBannerSourceSync`.
  useBannerSourceSync(videoRef, banner);

  // Ao entrar em cena, o banner recomeça do primeiro quadro — ele desliza
  // para dentro já contando a cena do início, como uma página virada.
  useEffect(() => {
    const video = videoRef.current;
    // Sem nenhum dado carregado não há para onde buscar, e mexer em
    // `currentTime` aí dá erro no Safari — recém-carregado ele já está no zero.
    if (isActive && video && video.readyState > 0) video.currentTime = 0;
  }, [isActive]);

  // Quem está fora de cena fica parado: três vídeos decodificando ao mesmo
  // tempo por nada. O play é sempre pedido daqui, nunca pelo atributo
  // `autoplay` — o atributo tocaria também os vizinhos fora de cena.
  usePlayback(videoRef, isActive);

  return (
    <video
      ref={videoRef}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 size-full object-cover transition-transform ease-[cubic-bezier(0.32,0.72,0,1)]",
        SLIDE_TRANSITION_CLASS,
        OFFSET_CLASS[offset],
      )}
      // Todos carregam parados, prontos para deslizar (`preload`); quem dá o
      // play é o efeito acima.
      preload="auto"
      loop
      muted
      playsInline
      onPlaying={onPlaying}
      // Trocar a fonte (`load()` de `useBannerSourceSync`) interrompe a reprodução; retoma aqui.
      onLoadedData={(event) => {
        if (isActive) event.currentTarget.play().catch(() => {});
      }}
    >
      {banner.videoSrcMobile && <source src={banner.videoSrcMobile} media={MOBILE_BANNER_MEDIA} />}
      {banner.videoSrcHevc && <source src={banner.videoSrcHevc} type={HEVC_VIDEO_TYPE} />}
      <source src={banner.videoSrc} />
    </video>
  );
}
