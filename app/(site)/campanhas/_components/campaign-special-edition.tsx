import { BookShowcase } from "@/components/book-showcase";
import { BookStatusBadge } from "@/components/book-status-badge";
import { FreeShippingTag } from "@/components/free-shipping-tag";
import { ShowcasePrice } from "@/components/showcase-price";
import { Badge } from "@/components/ui/badge";
import { VideoBanner } from "@/components/video-banner";

import type { CampaignDetail } from "../_data-access/get-campaign";
import { CampaignCta } from "./campaign-cta";
import { CampaignEditionChoice } from "./campaign-edition-choice";
import { CampaignStorySection } from "./campaign-story-section";
import { CampaignVideoDivider } from "./campaign-video-divider";
import { StoryBlocks } from "./story-blocks";

/**
 * Edição especial do título da campanha (`campaign.specialEdition`) — hoje a
 * Capa Lunar do Yanayag, variante de capa em tiragem numerada.
 *
 * Repete de propósito a vitrine de `campaign-showcase` (o mesmo
 * `BookShowcase`): mesma capa em vídeo tocando com controle de pausa e botão
 * de virar o exemplar, mesmo preço + selo, mesmo CTA de carrinho. A página já
 * ensinou o leitor a ler esse bloco como "o exemplar"; a edição limitada é o
 * mesmo exemplar com outra capa, então mudar o layout aqui só sugeriria um
 * produto de outra natureza. O que separa as duas é o kicker e a posição.
 *
 * Antes do bloco vem a faixa do título (`videoBannerSrc`), inteira. Depois da
 * vitrine, os textos que a aprofundam (`chapters`), com a mídia trocando de
 * lado, a faixa que anuncia a edição (`banner`) e, fechando, a escolha entre
 * as duas capas.
 */
export function CampaignSpecialEdition({
  specialEdition,
  offers,
  isClosed,
}: {
  specialEdition: CampaignDetail["specialEdition"];
  offers: CampaignDetail["offers"];
  isClosed: boolean;
}) {
  if (!specialEdition) {
    return null;
  }

  const { book, banner, chapters, choice } = specialEdition;

  return (
    <>
      {/* A faixa do título inteira, em 16:9 e sem recorte — o livro e a lua
          aparecem por completo. */}
      {book.videoBannerSrc ? <VideoBanner src={book.videoBannerSrc} size="full" /> : null}

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          {/* `items-start`: centralizada, a capa desceria junto quando o
              "Leia mais" abre. */}
          <BookShowcase book={book} className="lg:items-start">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                {specialEdition.kicker}
              </p>
              <h2 className="mt-4 text-balance font-display text-2xl text-foreground sm:text-3xl">
                {specialEdition.headline}
              </h2>
              {specialEdition.tagline ? (
                <p className="mt-2 max-w-xl font-serif text-lg text-foreground/60">
                  {specialEdition.tagline}
                </p>
              ) : null}
              <StoryBlocks
                blocks={specialEdition.body}
                label={specialEdition.headline}
                preview={specialEdition.preview}
                className="mt-4 max-w-xl text-foreground/70"
              />

              <ShowcasePrice
                amount={book.price.amount}
                originalAmount={book.originalPrice?.amount}
                className="mt-6"
              >
                {book.status === "pre-venda" ? <BookStatusBadge status={book.status} /> : null}
                <Badge variant="secondary">{specialEdition.badge}</Badge>
                {book.freeShipping ? <FreeShippingTag /> : null}
              </ShowcasePrice>

              <div className="mt-6">
                <CampaignCta book={book} label={specialEdition.ctaLabel} isClosed={isClosed} />
              </div>
            </div>
          </BookShowcase>
        </div>
      </section>

      {/* A vitrine acima tem a capa à esquerda; daqui a mídia alterna. */}
      {chapters.map((chapter, index) => (
        <CampaignStorySection
          key={chapter.heading}
          section={chapter}
          mediaSide={index % 2 === 0 ? "end" : "start"}
        />
      ))}

      {banner ? <CampaignVideoDivider banner={banner} /> : null}

      {choice ? (
        <CampaignEditionChoice choice={choice} offers={offers} isClosed={isClosed} />
      ) : null}
    </>
  );
}
