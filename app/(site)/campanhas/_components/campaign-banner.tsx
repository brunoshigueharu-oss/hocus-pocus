import Image from "next/image";

import { BreadcrumbTrail } from "@/components/breadcrumb-trail";
import type { Campaign } from "@/lib/data/schemas";
import { TONE_BACKGROUND_SOFT } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { CampaignBannerVideo } from "./campaign-banner-video";

/**
 * Faixa de abertura da campanha (node 211:1366 do Figma).
 *
 * No Figma é um retângulo cheio, sem texto: a arte da campanha ocupa a faixa
 * inteira e o título só aparece na seção "Sobre o projeto", logo abaixo. Aqui
 * a faixa se degrada como o resto do site — enquanto a editora não envia a
 * arte (`campaign.banner`), o lugar dela é preenchido pela cor do universo em
 * versão lavada, em vez de um retângulo cinza vazio; a cor cheia numa área
 * desse tamanho pesava mais que a própria campanha.
 *
 * A arte em vídeo segue o padrão mudo/loop/autoplay do `videoBannerSrc` do
 * livro (ver `video-banner.tsx`). Como o vídeo é o único elemento visual da
 * faixa, o `alt` vira um texto `sr-only` em vez de simplesmente marcar o
 * vídeo `aria-hidden`.
 *
 * A faixa sangra de ponta a ponta com cantos retos, como no site antigo — é o
 * único bloco full-bleed da página.
 *
 * A trilha de navegação fica acima da faixa, não sobre ela: sobre a arte
 * exigiria um scrim que o Figma não prevê.
 */
export function CampaignBanner({ campaign }: { campaign: Campaign }) {
  const { banner } = campaign;

  return (
    <>
      <BreadcrumbTrail
        className="mx-auto max-w-6xl px-4 pt-5 sm:px-6"
        items={[
          { href: "/", label: "Home" },
          { href: "/campanhas", label: "Campanhas" },
        ]}
      />

      <div
        className={cn(
          "relative mt-5 aspect-[16/9] w-full overflow-hidden sm:aspect-[1440/540]",
          banner ? "bg-muted" : TONE_BACKGROUND_SOFT[campaign.tone],
        )}
      >
        {banner?.kind === "video" ? (
          <>
            <CampaignBannerVideo
              src={banner.src}
              srcMobile={banner.srcMobile}
              srcHevc={banner.srcHevc}
              poster={banner.poster}
            />
            <span className="sr-only">{banner.alt}</span>
          </>
        ) : banner?.kind === "image" ? (
          <Image
            src={banner.src}
            alt={banner.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        ) : null}
      </div>
    </>
  );
}
