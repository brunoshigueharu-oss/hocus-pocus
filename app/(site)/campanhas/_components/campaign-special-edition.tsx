import { BookShowcase } from "@/components/book-showcase";
import { Badge } from "@/components/ui/badge";
import { VideoBanner } from "@/components/video-banner";

import type { CampaignDetail } from "../_data-access/get-campaign";
import { CampaignCta } from "./campaign-cta";

/**
 * Edição especial do título da campanha (`campaign.specialEdition`), fechando
 * a página — hoje a Edição Noite do Yanayag, variante de capa em tiragem
 * limitada.
 *
 * Repete de propósito a vitrine de `campaign-showcase` (o mesmo
 * `BookShowcase`): mesma capa em vídeo tocando com controle de pausa e botão
 * de virar o exemplar, mesmo CTA de carrinho. A página já
 * ensinou o leitor a ler esse bloco como "o exemplar"; a edição limitada é o
 * mesmo exemplar com outra capa, então mudar o layout aqui só sugeriria um
 * produto de outra natureza. O que separa as duas é o kicker e a posição —
 * esta vem depois de tudo, atrás de uma `border-t`, como último passo da
 * leitura.
 *
 * Sem preço: enquanto a editora não fechar o valor da tiragem (ver a nota em
 * `specialEdition`, em `lib/data/campaigns.ts`), mostrar o preço espelhado da
 * edição padrão prometeria um número que pode mudar.
 *
 * Antes do bloco vem a faixa de vídeo da edição (`book.videoBannerSrc`), na
 * mesma altura da faixa de abertura da campanha (`size="hero"` do
 * `VideoBanner`) — é a arte da variante noturna anunciando a seção, com o
 * mesmo peso visual do hero que abre a página. Some junto com o resto quando
 * o título não tem o asset.
 */
export function CampaignSpecialEdition({
  specialEdition,
  isClosed,
}: {
  specialEdition: CampaignDetail["specialEdition"];
  isClosed: boolean;
}) {
  if (!specialEdition) {
    return null;
  }

  const { book } = specialEdition;

  return (
    <>
      {book.videoBannerSrc ? (
        <VideoBanner src={book.videoBannerSrc} size="hero" />
      ) : null}

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <BookShowcase book={book} className="lg:gap-16">
            <div className="flex flex-col items-start gap-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                {specialEdition.kicker}
              </p>

              <div className="flex flex-col gap-4">
                <h2 className="text-balance font-display text-2xl text-foreground sm:text-3xl">
                  {specialEdition.headline}
                </h2>
                <p className="font-serif leading-relaxed text-foreground/70">
                  {specialEdition.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <CampaignCta book={book} label={specialEdition.ctaLabel} isClosed={isClosed} />
                <Badge variant="secondary">Tiragem limitada</Badge>
              </div>
            </div>
          </BookShowcase>
        </div>
      </section>
    </>
  );
}
