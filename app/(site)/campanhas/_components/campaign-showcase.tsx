import { BookShowcase } from "@/components/book-showcase";
import { BookStatusBadge } from "@/components/book-status-badge";
import { EmphasizedText } from "@/components/emphasized-text";
import { FreeShippingTag } from "@/components/free-shipping-tag";
import { ShowcasePrice } from "@/components/showcase-price";
import { Badge } from "@/components/ui/badge";
import type { Book, Campaign } from "@/lib/data/schemas";

import { CampaignCta } from "./campaign-cta";

type CampaignShowcaseProps = {
  campaign: Campaign;
  /** Título principal da campanha. */
  book: Book;
  isClosed: boolean;
};

/**
 * "Sobre o projeto" (node 211:1425 do Figma, com o miolo revisado a partir de
 * referência visual do usuário): a abertura do livro da campanha é a mesma
 * vitrine do topo das páginas de livro (`BookShowcase`) — a capa com o botão
 * de ver a contracapa à esquerda e, à direita, a ficha de leitura na mesma
 * ordem: kicker no lugar do breadcrumb, título, subtítulo, autoria, premissa,
 * preço + selo e CTA. A campanha lê igual a qualquer outra página de livro do
 * site.
 *
 * A premissa é a sinopse do título (ou a `description`, se ele ainda não tiver
 * uma), sob a chamada da campanha (`synopsisHeading`). Ao contrário da página
 * de livro, aqui ela aparece inteira, sem "Leia mais": é o gancho da campanha.
 */
export function CampaignShowcase({ campaign, book, isClosed }: CampaignShowcaseProps) {
  return (
    <section className="border-t border-border">
      <BookShowcase book={book} className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div>
          {/* Kicker + título ocupam o lugar do breadcrumb + H1 da página de livro. */}
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
            Sobre o projeto
          </p>
          <h1 className="mt-4 text-balance font-display text-4xl leading-[1.1] text-foreground sm:text-5xl">
            {campaign.title}
          </h1>

          {book.subtitle ? (
            <p className="mt-2 font-serif text-lg text-foreground/60">{book.subtitle}</p>
          ) : null}

          <p className="mt-1 font-serif text-base italic text-primary">Por {book.author.name}</p>

          <div className="mt-4 max-w-xl font-serif leading-relaxed">
            {campaign.synopsisHeading ? (
              <h2 className="mb-2 font-semibold text-foreground">{campaign.synopsisHeading}</h2>
            ) : null}
            <p className="whitespace-pre-line text-foreground/70">
              <EmphasizedText text={book.synopsis ?? campaign.description} />
            </p>
          </div>

          <ShowcasePrice
            amount={book.price.amount}
            originalAmount={book.originalPrice?.amount}
            className="mt-6"
          >
            {campaign.kind === "lancamento" ? <Badge>Lançamento</Badge> : null}
            {book.status === "pre-venda" ? <BookStatusBadge status={book.status} /> : null}
            {campaign.editionName ? <Badge variant="secondary">{campaign.editionName}</Badge> : null}
            {book.freeShipping ? <FreeShippingTag /> : null}
          </ShowcasePrice>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <CampaignCta book={book} label={campaign.ctaLabel} isClosed={isClosed} />
          </div>
        </div>
      </BookShowcase>
    </section>
  );
}
