"use client";

import { useEffect, useRef } from "react";

import {
  HEVC_VIDEO_TYPE,
  MOBILE_BANNER_MEDIA,
  pickBannerVideoSource,
} from "@/lib/use-banner-video-source";

type CampaignBannerVideoProps = {
  src: string;
  srcMobile?: string;
  srcHevc?: string;
  poster?: string;
};

/**
 * O vídeo da faixa de abertura da campanha. É o primeiro elemento grande da
 * página, então começa a baixar com o HTML (`preload="auto"`, sem
 * `LazyVideo`), e o `poster` cobre a faixa até o primeiro quadro chegar.
 *
 * Os `<source>` deixam o navegador escolher sozinho: a versão menor no
 * celular, a HEVC onde ele decodifica e a H.264 nos demais. O efeito refaz
 * essa escolha com `matchMedia` porque o Safari do iPhone avalia o `media`
 * antes do `meta viewport` valer e caía no vídeo grande — o mesmo conserto de
 * `hero-banner-video.tsx`.
 */
export function CampaignBannerVideo({ src, srcMobile, srcHevc, poster }: CampaignBannerVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_BANNER_MEDIA);

    function syncVideoSource() {
      const video = videoRef.current;
      if (!video) return;

      const wanted = pickBannerVideoSource(
        { videoSrc: src, videoSrcMobile: srcMobile, videoSrcHevc: srcHevc },
        { isMobile: query.matches, canPlayHevc: video.canPlayType(HEVC_VIDEO_TYPE) !== "" },
      );
      const current = video.currentSrc ? new URL(video.currentSrc).pathname : "";
      if (current === wanted) return;

      // `src` no elemento vale mais que os <source>; com `autoPlay`, o
      // navegador volta a tocar sozinho depois do `load()`.
      video.src = wanted;
      video.load();
    }

    syncVideoSource();
    query.addEventListener("change", syncVideoSource);
    return () => query.removeEventListener("change", syncVideoSource);
  }, [src, srcMobile, srcHevc]);

  return (
    <video
      ref={videoRef}
      aria-hidden="true"
      className="absolute inset-0 size-full object-cover"
      poster={poster}
      preload="auto"
      autoPlay
      loop
      muted
      playsInline
    >
      {srcMobile && <source src={srcMobile} media={MOBILE_BANNER_MEDIA} />}
      {srcHevc && <source src={srcHevc} type={HEVC_VIDEO_TYPE} />}
      <source src={src} />
    </video>
  );
}
