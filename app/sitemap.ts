import type { MetadataRoute } from "next";

import { PAGE_BOOKS } from "@/lib/data/books";
import { SITE_URL } from "@/lib/site-url";

/** Páginas públicas do site. Carrinho, checkout, conta e login ficam de fora:
 * não têm conteúdo para buscador. */
const STATIC_PATHS = ["/", "/catalogo", "/campanhas", "/sobre", "/contato", "/politicas"];

export default function sitemap(): MetadataRoute.Sitemap {
  const bookPaths = PAGE_BOOKS.map((book) => `/catalogo/${book.slug}`);

  return [...STATIC_PATHS, ...bookPaths].map((path) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
  }));
}
