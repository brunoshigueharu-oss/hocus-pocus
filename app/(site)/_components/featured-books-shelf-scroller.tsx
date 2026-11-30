"use client";

import { SnapCarousel } from "@/components/snap-carousel";
import type { FeaturedBook } from "../_data-access/get-featured-books";
import { FeaturedBookCard } from "./featured-book-card";

type FeaturedBooksShelfScrollerProps = {
  books: readonly FeaturedBook[];
};

/**
 * Prateleira de livros da Home, em carrossel infinito com encaixe — as opções
 * e o porquê de cada uma estão em `getSnapLoopOptions`
 * (`components/snap-carousel.tsx`), o padrão do `SnapCarousel`.
 *
 * `basis` cresce em degraus para o ritmo não mudar: ~1,6 cards no telefone,
 * ~2,4 no tablet e ~3,5 no desktop — sempre com um card cortado na borda,
 * que é o que conta que a fileira continua.
 *
 * As setas correm por cima da arte dos cards, que é escura: por isso o tom
 * `media` (o disco translúcido claro do Hero), e não o `background/80` que as
 * setas usam sobre página clara — nesse fundo ele vira um disco branco quase
 * opaco.
 */
export function FeaturedBooksShelfScroller({ books }: FeaturedBooksShelfScrollerProps) {
  return (
    <div className="mt-10">
      <SnapCarousel
        items={books}
        getKey={(book) => book.slug}
        renderItem={(book) => <FeaturedBookCard book={book} className="select-none" />}
        labels={{
          previous: "Livro anterior",
          next: "Próximo livro",
          dot: (index) => `Ir para ${books[index].title}`,
        }}
        contentClassName="-ml-5 sm:-ml-6"
        itemClassName="basis-[62%] pl-5 sm:basis-[42%] sm:pl-6 lg:basis-[28%]"
        arrowTone="media"
        dotsClassName="mt-2"
      />
    </div>
  );
}
