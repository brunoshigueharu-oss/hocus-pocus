import { BookPurchaseAction } from "@/components/book-purchase-action";
import { isPurchasable } from "@/lib/data/book-availability";
import type { Book, Campaign } from "@/lib/data/schemas";

import { CampaignPagesGallery } from "./campaign-pages-gallery";

type CampaignGallerySectionProps = {
  campaign: Campaign;
  primaryBook: Book | undefined;
  /** Ver `gallery` em `get-campaign.ts`. Vazia, a seção some. */
  gallery: NonNullable<Campaign["gallery"]>;
};

/**
 * "Visualização das páginas internas": o texto que prepara o olhar
 * (`galleryIntro` — a construção de mundo da obra), a fileira de páginas do
 * miolo e, fechando, o CTA de compra.
 */
export function CampaignGallerySection({ campaign, primaryBook, gallery }: CampaignGallerySectionProps) {
  if (gallery.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        {/* Bloco de abertura centralizado, numa coluna só: o título no
            eixo do meio e o texto logo abaixo, preso no `max-w-3xl` de
            medida de leitura — o mesmo eixo em que o CTA fecha a seção,
            depois da fileira.

            Antes esse texto era um `columns-2` de fluxo: com dois
            parágrafos de tamanhos muito diferentes (4 linhas contra 8, e
            `break-inside-avoid` impedindo que se partissem) a coluna da
            esquerda terminava no meio da altura da direita, e o buraco de
            quatro linhas no meio da seção era o que lia como torto.

            O texto em si fica alinhado à esquerda, não centralizado: são
            parágrafos de leitura, e oito linhas com as duas margens soltas
            custam caro para ler. Quem centraliza é a coluna. */}
        <h2 className="text-balance text-center font-display text-2xl text-foreground sm:text-3xl">
          Visualização das páginas internas
        </h2>

        {campaign.galleryIntro?.length ? (
          <div className="mx-auto mt-6 max-w-3xl font-serif leading-relaxed text-foreground/70">
            {campaign.galleryIntro.map((paragraph) => (
              <p key={paragraph} className="mt-6 first:mt-0">
                {paragraph}
              </p>
            ))}
          </div>
        ) : null}

        {/* Sem `mt` aqui: o trilho do carrossel já reserva o próprio
            respiro vertical para a página subir no hover. */}
        <CampaignPagesGallery images={gallery} />

        {/* Fecha a seção com a mesma pílula de CTA da vitrine, no eixo do
            título: quem desceu até aqui já viu o miolo e é onde a decisão
            de compra acontece — sem isso a única maneira de reservar era
            voltar ao topo da página. Mesmo rótulo (`ctaLabel`) e mesmo
            botão da vitrine, então os dois botões somam no
            mesmo item do carrinho. Fora da tiragem não aparece nada: o
            aviso de esgotado já está na vitrine e repeti-lo aqui só
            encerraria a seção com uma negativa. */}
        {primaryBook && isPurchasable(primaryBook.status) ? (
          <div className="mt-4 flex justify-center">
            <BookPurchaseAction book={primaryBook} label={campaign.ctaLabel} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
