import { AddToCartButton } from "@/components/add-to-cart-button";
import { LanguageFlag } from "@/components/language-flag";
import { resolveCartAvailability } from "@/lib/data/book-availability";
import type { Book } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

import { PaperTiltEffect } from "./paper-tilt-effect";

/**
 * Card de item avulso (ex. exemplar autografado), equivalente ao
 * "UpsellCardSection" do Figma. Retorna `null` quando `book.upsell` não
 * existe.
 *
 * Layout simples: card de texto (borda + fundo branco, igual ao resto do
 * site) ao lado das folhas soltas, sem nenhum painel colorido por trás delas
 * — nada muda no fundo da seção. O CTA é o botão de carrinho do site
 * (`AddToCartButton`), ou a pílula "Em breve" enquanto o extra não puder ser
 * comprado.
 */
export function UpsellCard({ book }: { book: Book }) {
  if (!book.upsell) {
    return null;
  }

  const { upsell } = book;
  // Mesma política do carrinho (`buildCartCatalog`): precisa do produto do
  // extra na Wix e de o livro estar à venda.
  const canBuy = resolveCartAvailability(upsell.wixProductId, book.status).available;

  return (
    // `overflow-hidden`: as folhas soltas são rotacionadas, então a caixa
    // delas passa alguns px além do container — o bastante para criar scroll
    // horizontal no mobile (a página "puxava" pro lado ao arrastar o dedo). O
    // corte cai na borda da seção, que é a borda da tela: nada visível se
    // perde.
    <section className="overflow-hidden border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-16">
          <div className="flex flex-col items-start gap-5 rounded-[28px] border border-border bg-card p-6 shadow-sm sm:p-10 lg:max-w-md lg:shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              Exclusivo Hocus Pocus
            </span>

            <h2 className="font-display text-2xl text-foreground sm:text-3xl">
              {upsell.title}
              {book.languageFlag ? (
                <LanguageFlag flag={book.languageFlag} />
              ) : null}
            </h2>

            <p className="font-serif leading-relaxed text-muted-foreground">
              {upsell.description}
            </p>

            <div className="mt-2 flex flex-col items-start gap-3">
              <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
                + {formatPrice(upsell.price.amount)}
              </span>
              {canBuy ? (
                <AddToCartButton type="upsell" slug={book.slug} label={upsell.ctaLabel} addedLabel="Adicionado!" />
              ) : (
                <span className="rounded-full border border-border px-7 py-3 text-sm font-medium text-muted-foreground">
                  Em breve
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center lg:justify-end">
            <PaperTiltEffect />
          </div>
        </div>
      </div>
    </section>
  );
}
