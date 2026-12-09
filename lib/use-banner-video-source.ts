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

/**
 * Vira `true` quando um arquivo HEVC deu erro mesmo com o `canPlayType`
 * dizendo que tocava — o Firefox no Windows promete HEVC e depois falha no
 * decodificador. Daí em diante, na visita inteira, só H.264.
 */
let isHevcBroken = false;

/** `canPlayType` devolve "" quando o navegador não toca. A resposta não muda
 * durante a visita, então é perguntada uma vez só. */
function canPlayHevc(): boolean {
  hevcSupport ??= document.createElement("video").canPlayType(HEVC_VIDEO_TYPE) !== "";
  return hevcSupport && !isHevcBroken;
}

function getSourcePath(video: HTMLVideoElement): string {
  return video.currentSrc ? new URL(video.currentSrc).pathname : "";
}

/**
 * Solta o arquivo e o decodificador de um vídeo que saiu da página. Um
 * <video> removido continua segurando os dois até o coletor de lixo passar;
 * no carrossel da Home, que monta um vídeo novo a cada troca, isso acumula, e
 * o Firefox no Windows fica sem decodificador e pinta o banner em branco.
 */
function releaseDetachedVideo(video: HTMLVideoElement): void {
  video.pause();
  video.removeAttribute("src");
  // Fora da árvore o React não mexe mais nos filhos: tirar os <source> é
  // o que impede o `load()` abaixo de escolher um deles de novo.
  video.replaceChildren();
  video.load();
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
    const mountedVideo = videoRef.current;

    function syncVideoSource() {
      const video = videoRef.current;
      if (!video) return;

      // No desktop, a versão HEVC entra só onde o navegador diz que toca —
      // `canPlayType` devolve "" quando não (ex.: Chrome sem decodificação
      // HEVC por hardware); aí fica o H.264. É a mesma escolha que o `type`
      // do <source> faz sozinho, então não força um segundo `load()`.
      const wanted = pickBannerVideoSource(
        { videoSrc, videoSrcMobile, videoSrcHevc },
        {
          isMobile: query.matches,
          canPlayHevc: !isHevcBroken && video.canPlayType(HEVC_VIDEO_TYPE) !== "",
        },
      );
      if (getSourcePath(video) === wanted) return;

      // `src` no elemento tem precedência sobre os <source> filhos, então não
      // depende mais do `media` ter sido avaliado na viewport certa.
      video.src = wanted;
      video.load();
    }

    // O HEVC prometido falhou: troca para o H.264 em vez de deixar o quadro
    // vazio. Só o arquivo HEVC cai aqui — erro no H.264 não tem para onde ir.
    function handleError() {
      const video = videoRef.current;
      if (!video || !videoSrcHevc || getSourcePath(video) !== videoSrcHevc) return;
      isHevcBroken = true;
      syncVideoSource();
    }

    syncVideoSource();
    query.addEventListener("change", syncVideoSource);
    mountedVideo?.addEventListener("error", handleError);
    return () => {
      query.removeEventListener("change", syncVideoSource);
      mountedVideo?.removeEventListener("error", handleError);
      // Só quando o vídeo saiu mesmo da página: a limpeza também roda quando
      // a fonte muda (e duas vezes no modo estrito do React), com ele no lugar.
      if (mountedVideo && !mountedVideo.isConnected) releaseDetachedVideo(mountedVideo);
    };
  }, [videoRef, videoSrc, videoSrcMobile, videoSrcHevc]);
}
