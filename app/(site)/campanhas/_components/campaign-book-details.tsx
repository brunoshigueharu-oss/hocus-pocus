import { BookSpecs } from "@/components/book-specs";
import type { Book, Campaign } from "@/lib/data/schemas";

type CampaignBookDetailsProps = {
  campaign: Campaign;
  /** Título principal da campanha. Sem ele não há autor nem ficha — a seção some. */
  book: Book | undefined;
  isSpecsEstimated: boolean;
};

/**
 * O mesmo modelo das páginas de livro (`AboutBookSection` do catálogo): duas
 * colunas, "O Livro" à esquerda e "Sobre o Autor" + ficha técnica à direita —
 * o mesmo `BookSpecs` de `components/`, não uma ficha paralela. O que muda é
 * a fonte do texto da coluna esquerda: na página de livro é o `excerpt`, aqui
 * é o texto da campanha (`bookIntro`, depois `recommendedIntro` +
 * `recommendedFor`, fechado por `recommendedOutro`), que é o argumento de
 * venda do financiamento. À direita, `authorNote` emenda na bio: a linhagem
 * literária da obra lida logo depois de quem são os autores.
 *
 * A ficha sai do título principal da campanha, não de campos próprios:
 * `lib/data/books` já é a fonte de verdade de páginas, formato e ISBN, e
 * duplicar isso no registro da campanha só criaria divergência. Por isso o
 * rótulo do Figma — "Ficha Técnica Estimada" — só vale enquanto a campanha
 * está aberta; com o livro já publicado, cai no título padrão do `BookSpecs`.
 */
export function CampaignBookDetails({ campaign, book: primaryBook, isSpecsEstimated }: CampaignBookDetailsProps) {
  if (!primaryBook) {
    return null;
  }

  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-16 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">O Livro</h2>

          {/* Abre a coluna: o que a obra é e de onde ela vem, antes da
              ponte que apresenta a lista. */}
          {campaign.bookIntro?.map((paragraph) => (
            <p
              key={paragraph}
              className="mt-6 font-serif leading-relaxed text-muted-foreground"
            >
              {paragraph}
            </p>
          ))}

          {campaign.recommendedIntro ? (
            <p className="mt-6 font-serif leading-relaxed text-muted-foreground">
              {campaign.recommendedIntro}
            </p>
          ) : null}

          {campaign.recommendedFor?.length ? (
            <ul className="ml-5 mt-6 flex list-disc flex-col gap-2 font-serif leading-relaxed text-muted-foreground">
              {campaign.recommendedFor.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}

          {campaign.recommendedOutro ? (
            <p className="mt-6 font-serif leading-relaxed text-muted-foreground">
              {campaign.recommendedOutro}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-12">
          <div>
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">Sobre o Autor</h2>
            <p className="mt-2 font-display text-lg text-foreground">
              {primaryBook.author.name}
            </p>
            {primaryBook.author.bio ? (
              /* `whitespace-pre-line`: a bio vem em parágrafos separados por
                 quebra dupla em `lib/data/books`. */
              <p className="mt-6 whitespace-pre-line font-serif leading-relaxed text-muted-foreground">
                {primaryBook.author.bio}
              </p>
            ) : null}

            {/* Emenda na bio, com o mesmo corpo de texto: a bio termina na
                dupla voltando à "fantasia pura", e a nota da campanha diz
                de que tradição literária essa fantasia vem. */}
            {campaign.authorNote ? (
              <p className="mt-6 font-serif leading-relaxed text-muted-foreground">
                {campaign.authorNote}
              </p>
            ) : null}
          </div>

          <BookSpecs
            book={primaryBook}
            heading={isSpecsEstimated ? "Ficha Técnica Estimada" : undefined}
          />
        </div>
      </div>
    </section>
  );
}
