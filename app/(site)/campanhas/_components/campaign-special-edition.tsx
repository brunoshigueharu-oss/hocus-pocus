import { BookShowcase } from "@/components/book-showcase";
import { BookStatusBadge } from "@/components/book-status-badge";
import { Badge } from "@/components/ui/badge";
import { VideoBanner } from "@/components/video-banner";
import { formatPrice } from "@/lib/format-price";

import type { CampaignDetail } from "../_data-access/get-campaign";
import { CampaignCta } from "./campaign-cta";
import { CampaignEditionChoice } from "./campaign-edition-choice";
import { StoryBlocks } from "./story-blocks";

/**
 * Edição especial do título da campanha (`campaign.specialEdition`) — hoje a
 * Capa da Lua do Yanayag, variante de capa em tiragem numerada.
 *
 * Repete de propósito a vitrine de `campaign-showcase` (o mesmo
 * `BookShowcase`): mesma capa em vídeo tocando com controle de pausa e botão
 * de virar o exemplar, mesmo preço + selo, mesmo CTA de carrinho. A página já
 * ensinou o leitor a ler esse bloco como "o exemplar"; a edição limitada é o
 * mesmo exemplar com outra capa, então mudar o layout aqui só sugeriria um
 * produto de outra natureza. O que separa as duas é o kicker e a posição.
 *
 * Antes do bloco vem a faixa de vídeo da edição (`book.videoBannerSrc`), na
 * mesma altura da faixa de abertura da campanha (`size="hero"` do
 * `VideoBanner`) — é a arte da variante noturna anunciando a seção, com o
 * mesmo peso visual do hero que abre a página. Some junto com o resto quando
 * o título não tem o asset.
 *
 * Depois da vitrine, os textos que aprofundam a edição (`chapters`) lado a
 * lado e, fechando, a escolha entre as duas capas.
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

  const { book, chapters, choice } = specialEdition;

  return (
    <>
      {book.videoBannerSrc ? (
        <VideoBanner src={book.videoBannerSrc} size="hero" />
      ) : null}

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <BookShowcase book={book} className="lg:gap-16">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                {specialEdition.kicker}
              </p>
              <h2 className="mt-4 text-balance font-display text-2xl text-foreground sm:text-3xl">
                {specialEdition.headline}
              </h2>
              <StoryBlocks blocks={specialEdition.body} className="mt-6" />

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
                  {formatPrice(book.price.amount)}
                </span>
                {book.status === "pre-venda" ? <BookStatusBadge status={book.status} /> : null}
                <Badge variant="secondary">{specialEdition.badge}</Badge>
              </div>

              <div className="mt-6">
                <CampaignCta book={book} label={specialEdition.ctaLabel} isClosed={isClosed} />
              </div>
            </div>
          </BookShowcase>

          {chapters.length > 0 ? (
            <div className="mt-20 grid gap-16 lg:grid-cols-2">
              {chapters.map((chapter) => (
                <div key={chapter.heading}>
                  <h3 className="text-balance font-display text-xl text-foreground sm:text-2xl">
                    {chapter.heading}
                  </h3>
                  <StoryBlocks blocks={chapter.body} className="mt-6" />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {choice ? (
        <CampaignEditionChoice choice={choice} offers={offers} isClosed={isClosed} />
      ) : null}
    </>
  );
}
