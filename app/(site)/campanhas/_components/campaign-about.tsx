import { AboutAuthor } from "@/components/about-author";
import type { Book, Campaign } from "@/lib/data/schemas";

import { StoryBlocks } from "./story-blocks";

type CampaignAboutProps = {
  campaign: Campaign;
  /** Título principal da campanha: dele saem as bios. */
  book: Book;
};

const BOOK_HEADING = "O Livro";

/**
 * "O Livro" e "Sobre os Autores" lado a lado: o mesmo bloco que abre a leitura
 * na página de livro (`about-book-section`), no mesmo lugar — logo depois do
 * parallax. O texto é a chamada de abertura da campanha (`opening`), com a frase
 * dela no papel de "Por onde começar?" das coleções; sem ele, a descrição.
 */
export function CampaignAbout({ campaign, book }: CampaignAboutProps) {
  const { opening, description } = campaign;

  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-16 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">{BOOK_HEADING}</h2>
          {opening ? (
            <>
              <p className="mt-6 font-serif font-semibold leading-relaxed text-foreground">
                {opening.heading}
              </p>
              <StoryBlocks
                blocks={opening.body}
                label={BOOK_HEADING}
                preview={opening.preview}
                className="mt-2"
              />
            </>
          ) : (
            <p className="mt-6 font-serif leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>

        <AboutAuthor author={book.author} isCollapsed />
      </div>
    </section>
  );
}
