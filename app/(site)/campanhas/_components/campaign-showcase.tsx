import { BookPurchaseAction } from "@/components/book-purchase-action";
import { BookShowcase } from "@/components/book-showcase";
import { BookSynopsis } from "@/components/book-synopsis";
import { Badge } from "@/components/ui/badge";
import type { Book, Campaign } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

type CampaignShowcaseProps = {
  campaign: Campaign;
  primaryBook: Book | undefined;
  /** Ver `storyParagraphs` em `get-campaign.ts`. */
  storyParagraphs: readonly string[];
};

/**
 * "Sobre o projeto" (node 211:1425 do Figma, com o miolo revisado a partir de
 * referência visual do usuário): a abertura do livro da campanha é a mesma
 * vitrine do topo das páginas de livro (`BookShowcase`) — a capa com o botão
 * de ver a contracapa à esquerda e, à direita, a ficha de leitura na mesma
 * ordem: kicker no lugar do breadcrumb, título, subtítulo, autoria, sinopse
 * com "Leia mais", preço + selo e CTA. A campanha lê igual a qualquer outra
 * página de livro do site.
 *
 * Ao lado da capa vai a premissa da história seguida do parágrafo de
 * ambientação da campanha, emendados num bloco só atrás do mesmo "Leia mais":
 * `BookSynopsis` é um `<p>` com `whitespace-pre-line`, então os dois vão
 * juntos numa string com quebra dupla e o "Leia mais" recolhe os dois de uma
 * vez.
 *
 * Sem título principal não há vitrine: sobra o cabeçalho com o parágrafo de
 * ambientação logo abaixo, na medida de leitura, em vez de sumir da página.
 */
export function CampaignShowcase({ campaign, primaryBook, storyParagraphs }: CampaignShowcaseProps) {
  // Kicker + título ocupam o lugar do breadcrumb + H1 da página de livro, e
  // são os mesmos com ou sem capa ao lado.
  const heading = (
    <>
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
        Sobre o projeto
      </p>
      <h1 className="mt-4 text-balance font-display text-4xl leading-[1.1] text-foreground sm:text-5xl">
        {campaign.title}
      </h1>
    </>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      {primaryBook ? (
        <BookShowcase book={primaryBook} className="lg:gap-16">
          <div>
            {heading}

            {primaryBook.subtitle ? (
              <p className="mt-2 font-serif text-lg text-foreground/60">{primaryBook.subtitle}</p>
            ) : null}

            <p className="mt-1 font-serif text-base italic text-primary">
              Por {primaryBook.author.name}
            </p>

            {storyParagraphs.length > 0 ? (
              <BookSynopsis text={storyParagraphs.join("\n\n")} locale={primaryBook.locale} />
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
                {formatPrice(primaryBook.price.amount)}
              </span>
              {campaign.kind === "lancamento" ? <Badge>Lançamento</Badge> : null}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-5">
              <BookPurchaseAction book={primaryBook} label={campaign.ctaLabel} />
            </div>
          </div>
        </BookShowcase>
      ) : (
        <div className="max-w-3xl">
          {heading}
          {storyParagraphs.map((paragraph) => (
            <p key={paragraph} className="mt-6 font-serif leading-relaxed text-foreground/70">
              {paragraph}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
