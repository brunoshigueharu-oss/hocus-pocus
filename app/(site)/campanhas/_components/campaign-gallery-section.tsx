import type { Book, Campaign } from "@/lib/data/schemas";

import { CampaignCta } from "./campaign-cta";
import { CampaignPagesGallery } from "./campaign-pages-gallery";
import { StoryBlocks } from "./story-blocks";

type CampaignGallerySectionProps = {
  campaign: Campaign;
  /** Título principal da campanha. */
  book: Book;
  /** Ver `gallery` em `get-campaign.ts`. Vazia, a seção some. */
  gallery: NonNullable<Campaign["gallery"]>;
  /** Ver `canBuyBook` em `get-campaign.ts`. */
  canBuyBook: boolean;
};

/**
 * "Visualização das páginas internas": o texto que prepara o olhar
 * (`campaign.pages` — a construção de mundo da obra), a fileira de páginas do
 * miolo e, fechando, o CTA de compra.
 */
export function CampaignGallerySection({ campaign, book, gallery, canBuyBook }: CampaignGallerySectionProps) {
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
        {campaign.pages ? (
          <div className="mx-auto max-w-3xl">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              Páginas internas
            </p>
            <h2 className="mt-3 text-balance text-center font-display text-2xl text-foreground sm:text-3xl">
              {campaign.pages.heading}
            </h2>
            <StoryBlocks
              blocks={campaign.pages.body}
              highlightAlign="center"
              className="mt-8"
            />
          </div>
        ) : (
          <h2 className="text-balance text-center font-display text-2xl text-foreground sm:text-3xl">
            Visualização das páginas internas
          </h2>
        )}

        {/* Sem `mt` aqui: o trilho do carrossel já reserva o próprio
            respiro vertical para a página subir no hover. */}
        <CampaignPagesGallery images={gallery} />

        {/* Fecha a seção com a mesma pílula de CTA da vitrine, no eixo do
            título: quem desceu até aqui já viu o miolo e é onde a decisão
            de compra acontece — sem isso a única maneira de reservar era
            voltar ao topo da página. Mesmo rótulo (`ctaLabel`) e mesmo
            botão da vitrine, então os dois botões somam no
            mesmo item do carrinho. Com a campanha encerrada ou o título
            esgotado não aparece nada: o aviso já está na vitrine e
            repeti-lo aqui só encerraria a seção com uma negativa. */}
        {canBuyBook ? (
          <div className="mt-4 flex justify-center">
            <CampaignCta book={book} label={campaign.ctaLabel} isClosed={false} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
