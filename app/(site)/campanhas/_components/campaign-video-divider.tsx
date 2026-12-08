import { VideoBanner } from "@/components/video-banner";
import type { CampaignVideoBanner } from "@/lib/data/schemas";

/**
 * Faixa de vídeo entre as seções, na proporção dos banners da Home. É o respiro
 * do texto: ponta a ponta, sem nada por cima.
 */
export function CampaignVideoDivider({ banner }: { banner: CampaignVideoBanner }) {
  return (
    <VideoBanner
      size="wide"
      src={banner.videoSrc}
      mobileSrc={banner.videoSrcMobile}
      hevcSrc={banner.videoSrcHevc}
      label={banner.alt}
    />
  );
}
