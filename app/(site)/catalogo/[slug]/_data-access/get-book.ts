import { BOOKS_BY_SLUG, BOOKS_BY_UNIVERSE, PUBLISHED_BOOKS } from "@/lib/data/books";
import { COMBOS } from "@/lib/data/combos";
import type { Book, Combo, Universe, UniverseFamilyCover } from "@/lib/data/schemas";
import { UNIVERSES_BY_SLUG } from "@/lib/data/universes";

export type BookDetail = {
  book: Book;
  universe: Universe;
};

/**
 * Retorna `undefined` em vez de chamar `notFound()`.
 *
 * O motivo é concreto: `generateMetadata` também faz este lookup, e não deve
 * disparar 404 de dentro da camada de dados. Quem decide o 404 é a page.
 */
export async function getBookBySlug(slug: string): Promise<BookDetail | undefined> {
  const book = BOOKS_BY_SLUG.get(slug);
  if (!book || !book.published) {
    return undefined;
  }

  const universe = UNIVERSES_BY_SLUG.get(book.universeSlug);
  if (!universe) {
    // Inalcançável: o `.refine()` em lib/data/books já garante a integridade
    // no boot. O guard existe para satisfazer o tipo sem recorrer a `!`.
    return undefined;
  }

  return { book, universe };
}

/** Slug do título de que `book` é uma edição — o dele mesmo, se for o original. */
function getTitleSlug(book: Book): string {
  return book.editionOf ?? book.slug;
}

/**
 * Outros títulos do mesmo universo. Fica vazio quando o universo tem a
 * composição `family` (ela já é a vitrine dos demais livros — ver
 * `getUniverseFamilyCovers`), e nunca inclui outra edição do próprio título:
 * "outros livros deste universo" mostrando o mesmo livro em outra edição não
 * acrescenta nada.
 */
export async function getRelatedBooks(book: Book, universe: Universe): Promise<readonly Book[]> {
  if (universe.family) return [];

  const sameUniverse = BOOKS_BY_UNIVERSE.get(book.universeSlug) ?? [];
  return sameUniverse.filter(
    (candidate) =>
      getTitleSlug(candidate) !== getTitleSlug(book) &&
      candidate.published &&
      candidate.catalogVisible,
  );
}

/**
 * Capas da composição `family` do universo, como devem aparecer na página de
 * `book`. A capa do título desta página aponta para a própria página: numa
 * outra edição do título (`editionOf`), a capa cadastrada no universo —
 * que é a da edição original — passa a levar o slug e o título desta edição.
 */
export async function getUniverseFamilyCovers(
  book: Book,
  universe: Universe,
): Promise<readonly UniverseFamilyCover[]> {
  const covers = universe.family?.covers ?? [];
  return covers.map((cover) =>
    cover.bookSlug === book.editionOf
      ? { ...cover, bookSlug: book.slug, caption: book.title }
      : cover,
  );
}

/** Livro-base de `book.compareEdition`, resolvido para exibir o título na legenda. */
export async function getCompareEditionBaseBook(book: Book): Promise<Book | undefined> {
  if (!book.compareEdition) {
    return undefined;
  }

  return BOOKS_BY_SLUG.get(book.compareEdition.baseBookSlug);
}

/** Alimenta `generateStaticParams` — todas as páginas de livro são estáticas. */
export function getAllBookSlugs(): readonly string[] {
  return PUBLISHED_BOOKS.map((book) => book.slug);
}

export type ResolvedCombo = {
  combo: Combo;
  /** Livros do kit, resolvidos e na ordem de `combo.bookSlugs`. */
  books: readonly Book[];
};

/**
 * Combos divulgados na página de `book`, com os livros já resolvidos.
 *
 * Filtra por `showOnBookSlugs` (onde a editora quer o combo), não pelo kit:
 * um combo pode aparecer na página de um livro que não faz parte dele — ver
 * `lib/data/combos.ts`.
 */
export async function getCombosForBook(book: Book): Promise<readonly ResolvedCombo[]> {
  return COMBOS.filter((combo) => combo.showOnBookSlugs.includes(book.slug)).map(
    (combo) => ({
      combo,
      books: combo.bookSlugs
        // `COMBOS` já validou no boot que todo slug do kit existe.
        .flatMap((slug) => BOOKS_BY_SLUG.get(slug) ?? []),
    }),
  );
}
