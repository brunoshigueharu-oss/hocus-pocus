import Link from "next/link";

import { BookPurchaseAction } from "@/components/book-purchase-action";
import { BookShowcase } from "@/components/book-showcase";
import { BreadcrumbTrail } from "@/components/breadcrumb-trail";
import { BookStatusBadge } from "@/components/book-status-badge";
import { BookSynopsis } from "@/components/book-synopsis";
import { LanguageFlag } from "@/components/language-flag";
import { isInStock } from "@/lib/data/book-availability";
import type { Book, Locale, Universe } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

import { BookGallery } from "./book-gallery";

type BookHeroProps = {
  book: Book;
  universe: Universe;
};

const LABELS: Record<
  Locale,
  {
    breadcrumbNav: string;
    catalog: string;
    byAuthor: (name: string) => string;
    buy: string;
    reserve: string;
    added: string;
    soldOut: string;
    seeUniverse: (name: string) => string;
  }
> = {
  pt: {
    breadcrumbNav: "Trilha de navegação",
    catalog: "Catálogo",
    byAuthor: (name) => `Por ${name}`,
    buy: "Comprar",
    reserve: "Reservar",
    added: "Adicionado!",
    soldOut: "Tiragem esgotada",
    seeUniverse: (name) => `Ver o universo ${name}`,
  },
  en: {
    breadcrumbNav: "Breadcrumb",
    catalog: "Catalog",
    byAuthor: (name) => `By ${name}`,
    buy: "Buy",
    reserve: "Reserve",
    added: "Added!",
    soldOut: "Sold out",
    seeUniverse: (name) => `See the ${name} universe`,
  },
};

/**
 * Abertura da página de livro, na casca clara (fundo branco).
 */
export function BookHero({ book, universe }: BookHeroProps) {
  const labels = LABELS[book.locale];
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
            label={labels.breadcrumbNav}
            items={[
              { href: "/", label: "Home" },
              { href: "/catalogo", label: labels.catalog },
              { href: universeHref, label: universe.name },
            ]}
          />

          <h1 className="mt-4 text-balance font-display text-4xl leading-[1.1] sm:text-5xl">
            {book.title}
            {book.languageFlag ? (
              <LanguageFlag flag={book.languageFlag} locale={book.locale} />
            ) : null}
          </h1>
          {book.subtitle ? (
            <p className="mt-2 font-serif text-lg text-foreground/60">
              {book.subtitle}
            </p>
          ) : null}

          <p className="mt-1 font-serif text-base italic text-primary">
            {labels.byAuthor(book.author.name)}
          </p>

          {book.synopsis ? <BookSynopsis text={book.synopsis} locale={book.locale} /> : null}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <span className="font-mono text-2xl font-bold text-foreground tabular-nums">
              {formatPrice(book.price.amount)}
            </span>
            <BookStatusBadge status={book.status} locale={book.locale} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <BookPurchaseAction
              book={book}
              label={isInStock(book.status) ? labels.buy : labels.reserve}
              addedLabel={labels.added}
              soldOutLabel={labels.soldOut}
              secondaryAction={
                <Link
                  href={universeHref}
                  className="text-sm font-medium text-foreground/70 underline-offset-4 hover:text-foreground hover:underline"
                >
                  {labels.seeUniverse(universe.name)}
                </Link>
              }
            />
          </div>
        </div>
      </BookShowcase>
    </section>
  );
}
