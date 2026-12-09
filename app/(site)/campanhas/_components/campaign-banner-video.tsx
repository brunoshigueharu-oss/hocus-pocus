"use client";

import { useRef } from "react";

import {
  HEVC_VIDEO_TYPE,
  MOBILE_BANNER_MEDIA,
  useBannerSourceSync,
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
 * celular, a HEVC onde ele decodifica e a H.264 nos demais. `useBannerSourceSync`
 * refaz essa escolha no navegador, por causa do Safari do iPhone.
 */
export function CampaignBannerVideo({ src, srcMobile, srcHevc, poster }: CampaignBannerVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Com `autoPlay`, o navegador volta a tocar sozinho depois da troca.
  useBannerSourceSync(videoRef, { videoSrc: src, videoSrcMobile: srcMobile, videoSrcHevc: srcHevc });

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
