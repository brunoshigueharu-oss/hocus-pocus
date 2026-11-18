import type { ReactNode } from "react";

import { BookCoverFlip } from "@/components/book-cover-flip";
import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type BookShowcaseProps = {
  book: Book;
  /** Conteúdo logo abaixo da capa, na mesma coluna (ex.: galeria de fotos). */
  belowCover?: ReactNode;
  className?: string;
  /** A coluna de leitura, à direita da capa. */
  children: ReactNode;
};

/**
 * Vitrine de um exemplar: a capa em vídeo (com o botão de virar) à esquerda e
 * a ficha de leitura à direita, na grade `0.8fr_1.2fr`. É o mesmo bloco no
 * topo da página de livro e nas duas vitrines de `/campanhas` — quem já leu
 * um sabe ler os outros como "o exemplar".
 */
export function BookShowcase({ book, belowCover, className, children }: BookShowcaseProps) {
  return (
    <div className={cn("grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center", className)}>
      <div className="mx-auto w-full max-w-xs lg:mx-0">
        <BookCoverFlip book={book} />
        {belowCover}
      </div>
      {children}
    </div>
  );
}
