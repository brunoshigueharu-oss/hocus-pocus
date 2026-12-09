import { CATALOG_BOOKS } from "@/lib/data/books";
import type { Book } from "@/lib/data/schemas";

type BookWithShelfArt = Book & { featuredCardImage: NonNullable<Book["featuredCardImage"]> };

/**
 * Título em destaque na Home: todo livro da vitrine com a arte da prateleira.
 * Só o que o card mostra — a prateleira é um carrossel (Client Component), e o
 * `Book` inteiro (sinopse, galeria, ficha) iria junto para o navegador.
 */
export type FeaturedBook = Pick<BookWithShelfArt, "slug" | "title" | "coverTone" | "featuredCardImage"> & {
  authorName: string;
};

function hasShelfArt(book: Book): book is BookWithShelfArt {
  return book.featuredCardImage !== undefined;
}

/**
 * Declarada `async` de propósito, mesmo sem I/O: é o ponto de troca para um
 * CMS ou banco no futuro, sem precisar alterar nenhum call site.
 */
export async function getFeaturedBooks(): Promise<readonly FeaturedBook[]> {
  return CATALOG_BOOKS.filter(hasShelfArt).map(({ slug, title, coverTone, featuredCardImage, author }) => ({
    slug,
    title,
    coverTone,
    featuredCardImage,
    authorName: author.name,
  }));
}
