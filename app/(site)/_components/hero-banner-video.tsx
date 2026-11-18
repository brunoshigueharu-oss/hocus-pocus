"use client";

import { useEffect, useRef } from "react";

import type { HomeBanner } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";
import { SLIDE_TRANSITION_CLASS, type SlideOffset } from "../_lib/slide-transition";

/** Breakpoint do vídeo quadrado — o mesmo `sm:` em que o container do
 * banner deixa de ser quadrado e vira a faixa 1785/650. */
const MOBILE_BANNER_MEDIA = "(max-width: 639px)";

/** Tipo do `videoSrcHevc`: HEVC Main, nível 5.0 (o 2560×932 gerado pelo
 * `hevc_videotoolbox`). A tag `hvc1` é a que o Safari exige. */
const HEVC_VIDEO_TYPE = 'video/mp4; codecs="hvc1.1.6.L150.B0"';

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

  // O <video> escolhe a fonte UMA vez, quando entra no documento, e nunca
  // reavalia o `media` dos <source>. No Safari do iPhone o primeiro slide (o
  // único que vem pronto no HTML do servidor) caía no vídeo widescreen mesmo
  // com o CSS já em modo mobile — provavelmente porque a media query é testada
  // antes de o `meta viewport` valer, contra os 980px iniciais. Chrome,
  // Firefox e Safari do macOS acertam. Aqui a escolha é refeita no cliente com
  // `matchMedia`, sem depender do `media`, e repetida quando o breakpoint muda
  // (girar o aparelho).
  useEffect(() => {
    const query = window.matchMedia(MOBILE_BANNER_MEDIA);

    function syncVideoSource() {
      const video = videoRef.current;
      if (!video) return;

      // No desktop, a versão HEVC entra só onde o navegador diz que toca —
      // `canPlayType` devolve "" quando não (ex.: Chrome sem decodificação
      // HEVC por hardware); aí fica o H.264. É a mesma escolha que o `type`
      // do <source> faz sozinho, então não força um segundo `load()`.
      const desktopSrc =
        banner.videoSrcHevc && video.canPlayType(HEVC_VIDEO_TYPE) !== ""
          ? banner.videoSrcHevc
          : banner.videoSrc;
      const wanted =
        query.matches && banner.videoSrcMobile ? banner.videoSrcMobile : desktopSrc;
      const current = video.currentSrc ? new URL(video.currentSrc).pathname : "";
      if (current === wanted) return;

      // `src` no elemento tem precedência sobre os <source> filhos, então não
      // depende mais do `media` ter sido avaliado na viewport certa.
      video.src = wanted;
      video.load();
    }

    syncVideoSource();
    query.addEventListener("change", syncVideoSource);
    return () => query.removeEventListener("change", syncVideoSource);
  }, [banner]);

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
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) video.play().catch(() => {});
    else video.pause();
  }, [isActive]);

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
      // Trocar a fonte (`load()` acima) interrompe a reprodução; retoma aqui.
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
