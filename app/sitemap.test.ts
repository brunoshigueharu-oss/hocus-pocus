import { describe, expect, it } from "vitest";

import { BOOKS } from "@/lib/data/books";
import { SITE_URL } from "@/lib/site-url";

import sitemap from "./sitemap";

describe("sitemap", () => {
  const urls = sitemap().map((entry) => entry.url);

  it("lista a home e as páginas de livro com endereço absoluto", () => {
    expect(urls).toContain(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/catalogo/necroplanta`);
    expect(urls.every((url) => url.startsWith(SITE_URL))).toBe(true);
  });

  it("deixa de fora título sem página", () => {
    const hiddenSlugs = BOOKS.filter((book) => book.visibility === "hidden").map(
      (book) => book.slug,
    );
    for (const slug of hiddenSlugs) {
      expect(urls).not.toContain(`${SITE_URL}/catalogo/${slug}`);
    }
  });

  it("não repete endereço", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});
