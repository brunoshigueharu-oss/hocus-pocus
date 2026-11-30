import { AboutAuthor } from "@/components/about-author";
import type { Book, StorySection } from "@/lib/data/schemas";

import { CampaignStorySection } from "./campaign-story-section";

type CampaignAuthorsProps = {
  /** O que a obra representa para os autores (`campaign.authors`). */
  section: StorySection | undefined;
  /** Título principal da campanha: dele saem as bios. */
  book: Book;
};

/**
 * Quem fez a obra: o texto da campanha sobre a dupla e, abaixo, o mesmo "Sobre
 * o(s) Autor(es)" da página de livro. São textos de naturezas diferentes — o
 * da campanha é sobre esta obra; a bio é da pessoa, e vale para qualquer
 * título dela.
 */
export function CampaignAuthors({ section, book }: CampaignAuthorsProps) {
  return (
    <>
      {section ? <CampaignStorySection section={section} /> : null}

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <AboutAuthor author={book.author} isWide />
        </div>
      </section>
    </>
  );
}
