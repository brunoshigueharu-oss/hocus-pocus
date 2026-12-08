import { useSyncExternalStore } from "react";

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
