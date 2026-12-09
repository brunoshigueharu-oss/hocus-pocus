import Image from "next/image";

import { VideoBanner } from "@/components/video-banner";
import type { StoryMedia, StorySection } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

import { StoryBlocks } from "./story-blocks";
import { StoryHeading } from "./story-heading";
import { StoryIntro } from "./story-intro";

type MediaSide = "start" | "end";

type CampaignStorySectionProps = {
  section: StorySection;
  /** De que lado fica a mídia do trecho, quando ele tem uma. A página alterna
   * os lados para o olho não descer sempre pela mesma coluna. */
  mediaSide?: MediaSide;
};

/**
 * Trecho do texto da campanha, na grade de duas colunas da página de livro: com
 * mídia (`section.media`), texto de um lado e imagem ou vídeo do outro; sem
 * mídia, o título de um lado e o texto do outro (`StoryIntro`).
 */
export function CampaignStorySection({ section, mediaSide = "end" }: CampaignStorySectionProps) {
  const { heading, body, preview, media } = section;

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        {media ? (
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <StoryHeading>{heading}</StoryHeading>
              <StoryBlocks blocks={body} label={heading} preview={preview} className="mt-6" />
            </div>
            <SectionMedia
              media={media}
              className={mediaSide === "start" ? "lg:order-first" : undefined}
            />
          </div>
        ) : (
          <StoryIntro section={section} />
        )}
      </div>
    </section>
  );
}

const IMAGE_ASPECT_CLASS: Record<NonNullable<StoryMedia["aspect"]>, string> = {
  "4/3": "aspect-[4/3]",
  "16/9": "aspect-video",
};

/**
 * A mídia do trecho, num quadro 4:3 (ou 16:9, na foto larga). Fica presa no topo enquanto o
 * texto ao lado está aberto e passa da altura dela — sem isso, abrir o "Leia
 * mais" empurraria a imagem para o meio da coluna.
 */
function SectionMedia({ media, className }: { media: StoryMedia; className?: string }) {
  return (
    <div className={cn("lg:sticky lg:top-24 lg:self-start", className)}>
      {media.kind === "video" ? (
        <VideoBanner src={media.src} size="inline" label={media.alt} />
      ) : (
        // O fio em volta: parte das artes é traço preto sobre branco e, sem
        // ele, a imagem não teria borda contra a página.
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl ring-1 ring-foreground/10",
            IMAGE_ASPECT_CLASS[media.aspect ?? "4/3"],
          )}
        >
          <Image
            src={media.src}
            alt={media.alt}
            fill
            sizes="(min-width: 1152px) 544px, (min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>
      )}
    </div>
  );
}
