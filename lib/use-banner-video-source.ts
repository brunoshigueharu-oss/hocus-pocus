import { useEffect, useSyncExternalStore, type RefObject } from "react";

/** Breakpoint do vídeo quadrado — o mesmo `sm:` em que o container do
 * banner deixa de ser quadrado e vira faixa. */
export const MOBILE_BANNER_MEDIA = "(max-width: 639px)";

/** Tipo do `videoSrcHevc`: HEVC Main, nível 5.0 (o 2560×932 gerado pelo
 * `hevc_videotoolbox`). A tag `hvc1` é a que o Safari exige. */
export const HEVC_VIDEO_TYPE = 'video/mp4; codecs="hvc1.1.6.L150.B0"';

export type BannerVideoSources = {
  videoSrc: string;
  /** Recorte quadrado, para telas abaixo de `sm`. */
  videoSrcMobile?: string;
  /** O mesmo `videoSrc` em HEVC, onde o navegador decodifica. */
  videoSrcHevc?: string;
};

/** Qual arquivo do banner tocar nesta tela, neste navegador. */
export function pickBannerVideoSource(
  { videoSrc, videoSrcMobile, videoSrcHevc }: BannerVideoSources,
  { isMobile, canPlayHevc }: { isMobile: boolean; canPlayHevc: boolean },
): string {
  if (isMobile && videoSrcMobile) return videoSrcMobile;
  return canPlayHevc && videoSrcHevc ? videoSrcHevc : videoSrc;
}

let hevcSupport: boolean | undefined;

/** `canPlayType` devolve "" quando o navegador não toca. A resposta não muda
 * durante a visita, então é perguntada uma vez só. */
function canPlayHevc(): boolean {
  hevcSupport ??= document.createElement("video").canPlayType(HEVC_VIDEO_TYPE) !== "";
  return hevcSupport;
}

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(MOBILE_BANNER_MEDIA);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * A fonte do banner para esta tela, refeita quando o breakpoint muda (girar o
 * aparelho). No servidor vale o `videoSrc`; quem usa só carrega o arquivo
 * perto da tela (`LazyVideo`), depois de a escolha certa já ter sido feita.
 */
export function useBannerVideoSource(sources: BannerVideoSources): string {
  return useSyncExternalStore(
    subscribe,
    () =>
      pickBannerVideoSource(sources, {
        isMobile: window.matchMedia(MOBILE_BANNER_MEDIA).matches,
        canPlayHevc: canPlayHevc(),
      }),
    () => sources.videoSrc,
  );
}

/**
 * Para o vídeo que já vem no HTML com `<source>` (o topo da Home e da
 * campanha, que não podem esperar o `LazyVideo`): refaz no navegador a
 * escolha da fonte e a repete quando o breakpoint muda (girar o aparelho).
 *
 * O <video> escolhe a fonte UMA vez, quando entra no documento, e nunca
 * reavalia o `media` dos <source>. No Safari do iPhone o vídeo que vem pronto
 * do servidor caía no widescreen mesmo com o CSS já em modo mobile —
 * provavelmente porque a media query é testada antes de o `meta viewport`
 * valer, contra os 980px iniciais. Chrome, Firefox e Safari do macOS acertam.
 *
 * Trocar a fonte (`load()`) interrompe a reprodução: quem usa retoma o play
 * (`autoPlay` no elemento, ou `onLoadedData`).
 */
export function useBannerSourceSync(
  videoRef: RefObject<HTMLVideoElement | null>,
  { videoSrc, videoSrcMobile, videoSrcHevc }: BannerVideoSources,
): void {
  useEffect(() => {
    const query = window.matchMedia(MOBILE_BANNER_MEDIA);

    function syncVideoSource() {
      const video = videoRef.current;
      if (!video) return;

      // No desktop, a versão HEVC entra só onde o navegador diz que toca —
      // `canPlayType` devolve "" quando não (ex.: Chrome sem decodificação
      // HEVC por hardware); aí fica o H.264. É a mesma escolha que o `type`
      // do <source> faz sozinho, então não força um segundo `load()`.
      const wanted = pickBannerVideoSource(
        { videoSrc, videoSrcMobile, videoSrcHevc },
        { isMobile: query.matches, canPlayHevc: video.canPlayType(HEVC_VIDEO_TYPE) !== "" },
      );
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
  }, [videoRef, videoSrc, videoSrcMobile, videoSrcHevc]);
}
