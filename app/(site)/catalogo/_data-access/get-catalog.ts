import { CATALOG_BOOKS } from "@/lib/data/books";
import type { Book, Universe } from "@/lib/data/schemas";
import { UNIVERSES_BY_SLUG } from "@/lib/data/universes";

export type Catalog = {
  books: readonly Book[];
  /** Universo pedido em `?universo=`, quando ele existe. */
  universe: Universe | undefined;
  /** O filtro pediu um universo que não existe: o catálogo vem completo. */
  isInvalidFilter: boolean;
  /** Universos com pelo menos um título na vitrine — vários dos cadastrados
   *  em lib/data/universes.ts ainda não têm título. */
  totalUniverses: number;
};

/**
 * Declarada `async` de propósito, mesmo sem I/O — mesmo padrão de
 * app/_data-access/get-hero-banners.ts: ponto de troca para CMS/DB futuro sem
 * alterar o call site.
 *
 * `universeFilter` é o `?universo=` cru da URL (ver `book-hero.tsx`): um slug
 * conhecido filtra o catálogo para aquele universo; qualquer outro valor
 * (slug desconhecido, parâmetro repetido) devolve o catálogo completo e marca
 * `isInvalidFilter`.
 */
export async function getCatalog(universeFilter?: string | string[]): Promise<Catalog> {
  const universe =
    typeof universeFilter === "string" ? UNIVERSES_BY_SLUG.get(universeFilter) : undefined;
  const books = universe
    ? CATALOG_BOOKS.filter((book) => book.universeSlug === universe.slug)
    : CATALOG_BOOKS;

  return {
    books,
    universe,
    isInvalidFilter: universeFilter !== undefined && !universe,
    totalUniverses: new Set(books.map((book) => book.universeSlug)).size,
  };
}
