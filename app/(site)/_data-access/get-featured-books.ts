import { CATALOG_BOOKS } from "@/lib/data/books";
import type { Book } from "@/lib/data/schemas";

/** Título em destaque na Home: todo livro da vitrine com a arte da prateleira. */
export type FeaturedBook = Book & { featuredCardImage: NonNullable<Book["featuredCardImage"]> };

function isFeatured(book: Book): book is FeaturedBook {
  return book.featuredCardImage !== undefined;
}

/**
 * Declarada `async` de propósito, mesmo sem I/O: é o ponto de troca para um
 * CMS ou banco no futuro, sem precisar alterar nenhum call site.
 */
export async function getFeaturedBooks(): Promise<readonly FeaturedBook[]> {
  return CATALOG_BOOKS.filter(isFeatured);
}
