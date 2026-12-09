"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Moon, Sun } from "lucide-react";

import { LazyVideo } from "@/components/lazy-video";
import { MediaControlButton } from "@/components/media-control-button";
import { PlayPauseButton } from "@/components/play-pause-button";
import { useBannerVideoSource } from "@/lib/use-banner-video-source";
import { useVideoStack } from "@/lib/use-video-stack";
import { cn } from "@/lib/utils";

type VideoBannerSize = "default" | "hero" | "wide" | "full" | "inline";
type VideoBannerLayout = VideoBannerSize | "fullscreen";

const SECTION_LAYOUT_CLASS: Record<VideoBannerLayout, string> = {
  default: "border-t border-border bg-background",
  hero: "aspect-[16/9] border-t border-border bg-background sm:aspect-[1440/540]",
  // Os banners da Home (2560×932): têm texto na arte, então nada de recorte —
  // no celular entra a versão quadrada, e o quadro acompanha.
  wide: "aspect-square border-t border-border bg-muted sm:aspect-[2560/932]",
  // Vídeo 16:9 inteiro, sem recorte em nenhuma tela.
  full: "aspect-video border-t border-border bg-background",
  // Dentro de uma coluna, ao lado de um texto.
  inline: "aspect-[4/3] overflow-hidden rounded-2xl bg-muted",
  fullscreen: "h-screen w-screen bg-black",
};

const VIDEO_LAYOUT_CLASS: Record<VideoBannerLayout, string> = {
  default: "h-56 w-full object-cover sm:h-72 md:h-80 lg:h-96",
  hero: "absolute inset-0 size-full object-cover",
  wide: "absolute inset-0 size-full object-cover",
  full: "absolute inset-0 size-full object-cover",
  inline: "absolute inset-0 size-full object-cover",
  fullscreen: "absolute inset-0 size-full object-contain",
};

/**
 * Faixa de vídeo em largura cheia. No tamanho `"default"` a altura separa
 * duas seções sem virar um segundo hero (`h-56` → `lg:h-96`) — é o que o
 * catálogo usa, entre o card de exemplar avulso e o destaque do universo
 * (`video-banner-section.tsx`). Mesmo padrão mudo/loop/autoplay do vídeo de
 * capa (ver `components/book-cover-flip.tsx`).
 *
 * `size="hero"` troca a altura fixa pelo mesmo `aspect-[16/9] sm:aspect-
 * [1440/540]` da faixa de abertura da campanha (`campaign-banner.tsx`); `wide`
 * é a proporção dos banners da Home, com `hevcSrc`/`mobileSrc` escolhidos por
 * tela e navegador; `full` é o vídeo 16:9 inteiro; `inline` é um quadro
 * arredondado dentro de uma coluna.
 *
 * `label` é para a faixa cuja arte informa algo (texto no vídeo): vira texto
 * para leitor de tela. Sem ele, o vídeo é só decorativo.
 *
 * Com `nightSrc`, os dois vídeos ficam empilhados e sempre tocando (ambos
 * mudos, custo de decode desprezível numa faixa desse tamanho) — alternar só
 * troca a opacidade, sem recarregar o vídeo nem perder o ponto do loop. Por
 * isso o botão de pausa vale para a pilha inteira (`useVideoStack`).
 */
export function VideoBanner({
  src,
  nightSrc,
  mobileSrc,
  hevcSrc,
  label,
  size = "default",
}: {
  src: string;
  nightSrc?: string;
  mobileSrc?: string;
  hevcSrc?: string;
  label?: string;
  size?: VideoBannerSize;
}) {
  const daySrc = useBannerVideoSource({
    videoSrc: src,
    videoSrcMobile: mobileSrc,
    videoSrcHevc: hevcSrc,
  });
  const containerRef = useRef<HTMLElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  const dayRef = useRef<HTMLVideoElement>(null);
  const nightRef = useRef<HTMLVideoElement>(null);
  const { isPlaying, toggle: handleTogglePlay } = useVideoStack([dayRef, nightRef]);
  const [isNight, setIsNight] = useState(false);

  useEffect(() => {
    function syncFullscreen() {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function handleToggleFullscreen() {
    setFullscreenError("");
    const video = (isNight ? nightRef.current : dayRef.current) as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      } else {
        setFullscreenError("Tela cheia indisponível neste navegador.");
      }
    } catch {
      setFullscreenError("Não foi possível abrir a tela cheia. Tente novamente.");
    }
  }

  // A faixa tem três formatos e cada um define, de uma vez, a caixa da seção
  // e o encaixe do vídeo dentro dela.
  const layout = isFullscreen ? "fullscreen" : size;
  // Em tela cheia a troca dia/noite é seca: o crossfade é da faixa na página.
  const videoClassName = cn(
    VIDEO_LAYOUT_CLASS[layout],
    !isFullscreen && "transition-opacity duration-500",
  );

  return (
    <section
      ref={containerRef}
      className={cn("group/video relative", SECTION_LAYOUT_CLASS[layout])}
    >
      {/* Faixa fica no meio da página: só baixa quando o usuário chega nela. */}
      <LazyVideo
        // Trocar o `src` de um vídeo em curso o deixa parado; com a `key`, a
        // troca de fonte (girar o aparelho) remonta o elemento e ele volta a
        // tocar pela regra de sempre.
        key={daySrc}
        ref={dayRef}
        aria-hidden="true"
        className={cn(videoClassName, isNight && "opacity-0")}
        src={daySrc}
        autoPlay
        loop
        muted
        playsInline
      />
      {nightSrc ? (
        <LazyVideo
          ref={nightRef}
          aria-hidden="true"
          className={cn("absolute inset-0", videoClassName, !isNight && "opacity-0")}
          src={nightSrc}
          autoPlay
          loop
          muted
          playsInline
        />
      ) : null}
      {label ? <span className="sr-only">{label}</span> : null}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <PlayPauseButton
          isPlaying={isPlaying}
          onToggle={handleTogglePlay}
          className="group-hover/video:opacity-80"
        />
        <MediaControlButton
          onClick={handleToggleFullscreen}
          aria-label={isFullscreen ? "Sair da tela cheia" : "Ampliar vídeo em tela cheia"}
          className="group-hover/video:opacity-80"
        >
          {isFullscreen ? <Minimize className="size-3.5" /> : <Maximize className="size-3.5" />}
        </MediaControlButton>
        {nightSrc ? (
          <MediaControlButton
            onClick={() => setIsNight((prev) => !prev)}
            aria-label={isNight ? "Ver versão diurna" : "Ver versão noturna"}
            className="group-hover/video:opacity-80"
          >
            {isNight ? (
              <Moon className="size-3.5 fill-current" />
            ) : (
              <Sun className="size-3.5 fill-current" />
            )}
          </MediaControlButton>
        ) : null}
      </div>
      {fullscreenError ? (
        <p role="status" className="absolute right-3 top-14 z-10 rounded bg-black/75 px-3 py-2 text-sm text-white">
          {fullscreenError}
        </p>
      ) : null}
    </section>
  );
}
