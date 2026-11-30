import Link from "next/link";

import { BookPurchaseAction } from "@/components/book-purchase-action";
import { BookShowcase } from "@/components/book-showcase";
import { BreadcrumbTrail } from "@/components/breadcrumb-trail";
import { BookStatusBadge } from "@/components/book-status-badge";
import { BookSynopsis } from "@/components/book-synopsis";
import { LanguageFlag } from "@/components/language-flag";
import { getPurchaseLabel } from "@/lib/data/book-availability";
import type { Book, Universe } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

import { BookGallery } from "./book-gallery";

type BookHeroProps = {
  book: Book;
  universe: Universe;
};

/**
 * Abertura da página de livro, na casca clara (fundo branco).
 */
export function BookHero({ book, universe }: BookHeroProps) {
  const universeHref = `/catalogo?universo=${universe.slug}`;

  return (
    <section className="relative overflow-hidden bg-background text-foreground">
      <BookShowcase
        book={book}
        className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12"
        belowCover={
          book.gallery && book.gallery.length > 0 ? (
            <BookGallery images={book.gallery} bookTitle={book.title} />
          ) : null
        }
      >
        <div>
          <BreadcrumbTrail
            label="Trilha de navegação"
            items={[
              { href: "/", label: "Home" },
              { href: "/catalogo", label: "Catálogo" },
              { href: universeHref, label: universe.name },
            ]}
          />

          <h1 className="mt-4 text-balance font-display text-4xl leading-[1.1] sm:text-5xl">
            {book.title}
            {book.languageFlag ? (
              <LanguageFlag flag={book.languageFlag} />
            ) : null}
          </h1>
          {book.subtitle ? (
            <p className="mt-2 font-serif text-lg text-foreground/60">
              {book.subtitle}
            </p>
          ) : null}

          <p className="mt-1 font-serif text-base italic text-primary">
            Por {book.author.name}
          </p>

          {book.synopsis ? <BookSynopsis text={book.synopsis} /> : null}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
              {formatPrice(book.price.amount)}
            </span>
            <BookStatusBadge status={book.status} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <BookPurchaseAction
              book={book}
              label={getPurchaseLabel(book.status)}
              secondaryAction={
                <Link
                  href={universeHref}
                  className="text-sm font-medium text-foreground/70 underline-offset-4 hover:text-foreground hover:underline"
                >
                  Ver o universo {universe.name}
                </Link>
              }
            />
          </div>
        </div>
      </BookShowcase>
    </section>
  );
}
