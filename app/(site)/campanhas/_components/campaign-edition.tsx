import { BookSpecs } from "@/components/book-specs";
import type { Book, StorySection } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

import { StoryBlocks } from "./story-blocks";
import { StoryHeading } from "./story-heading";

type CampaignEditionProps = {
  /** A edição e para quem ela é (`campaign.edition`). */
  section: StorySection | undefined;
  /** Título principal da campanha: dele sai a ficha técnica. */
  book: Book;
  isSpecsEstimated: boolean;
};

/**
 * A edição, em duas colunas: à esquerda o texto da campanha (para quem ela é),
 * à direita a ficha técnica — o mesmo `BookSpecs` da página de livro, não uma
 * ficha paralela. A ficha sai do título principal, não de campos próprios:
 * `lib/data/books` já é a fonte de verdade de páginas, formato e ISBN, e
 * duplicar isso no registro da campanha só criaria divergência. Por isso o
 * rótulo do Figma — "Ficha Técnica Estimada" — só vale enquanto a campanha
 * está aberta; com o livro já publicado, cai no título padrão do `BookSpecs`.
 */
export function CampaignEdition({ section, book, isSpecsEstimated }: CampaignEditionProps) {
  if (!section && !book.specs) {
    return null;
  }

  return (
    <section className="border-t border-border">
      <div
        className={cn(
          "mx-auto grid max-w-6xl gap-16 px-4 py-16 sm:px-6 sm:py-20",
          section && book.specs && "lg:grid-cols-2",
        )}
      >
        {section ? (
          <div>
            <StoryHeading>{section.heading}</StoryHeading>
            <StoryBlocks
              blocks={section.body}
              label={section.heading}
              preview={section.preview}
              className="mt-6"
            />
          </div>
        ) : null}

        <BookSpecs
          book={book}
          heading={isSpecsEstimated ? "Ficha Técnica Estimada" : undefined}
        />
      </div>
    </section>
  );
}
