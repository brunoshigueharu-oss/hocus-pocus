"use client";

import { useRef } from "react";
import Link from "next/link";

import type { Book, BookStatus } from "@/lib/data/schemas";
import { CoverFrame } from "./book-cover/cover-frame";
import { HoverCoverVideo, type HoverCoverVideoHandle } from "./book-cover/hover-cover-video";
import { BookStatusBadge } from "./book-status-badge";
import { FreeShippingTag } from "./free-shipping-tag";
import { LanguageFlag } from "./language-flag";
import { Price } from "./price";

type BookCardProps = {
  book: Book;
};

/** Na grade, "disponível" é o estado normal e não ganha selo: o badge só
 * aparece para o que foge dele. Tabela, e não comparação solta, para um
 * status novo obrigar a decidir aqui também. */
const SHOWS_STATUS_BADGE: Record<BookStatus, boolean> = {
  disponivel: false,
  "pre-venda": true,
  esgotado: true,
};

/**
 * Card de livro — usado no Catálogo, nos relacionados e na estante do Perfil.
 *
 * Só o título é link; ele se estica sobre o card inteiro com `after:inset-0`.
 * Assim o card todo é clicável, mas existe uma única parada de tabulação, e o
 * leitor de tela anuncia o link pelo título (não pela descrição da capa).
 *
 * Esse mesmo link esticado fica por cima do vídeo da capa na pilha de
 * empilhamento, então o hover precisa ser detectado aqui no `<article>` (que
 * o recebe normalmente, por ser ancestral do link) e repassado ao vídeo via
 * ref — o próprio `HoverCoverVideo` nunca veria o mouseenter/mouseleave.
 */
export function BookCard({ book }: BookCardProps) {
  const coverRef = useRef<HoverCoverVideoHandle>(null);

  return (
    <article
      className="group relative flex flex-col"
      onMouseEnter={() => coverRef.current?.play()}
      onMouseLeave={() => coverRef.current?.pause()}
      onFocus={() => coverRef.current?.play()}
      onBlur={() => coverRef.current?.pause()}
    >
      <CoverFrame title={book.title} alt={book.coverAlt} video={book.coverVideo}>
        {(video) => <HoverCoverVideo ref={coverRef} video={video} />}
      </CoverFrame>

      <div className="mt-4 flex flex-1 flex-col items-center text-center">
        <span className="font-serif text-xs italic uppercase tracking-[0.1em] text-muted-foreground">
          {book.author.name}
        </span>

        <h3 className="mt-1 font-display text-xl leading-tight text-foreground">
          <Link
            href={`/catalogo/${book.slug}`}
            className="rounded underline underline-offset-4 outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {book.title}
            {book.languageFlag ? (
              <LanguageFlag flag={book.languageFlag} className="h-[0.6em]" />
            ) : null}
          </Link>
        </h3>

        {book.subtitle ? (
          <p className="mt-1 font-serif text-sm text-muted-foreground">
            {book.subtitle}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <Price
            amount={book.price.amount}
            originalAmount={book.originalPrice?.amount}
            className="text-sm"
          />
          {SHOWS_STATUS_BADGE[book.status] ? <BookStatusBadge status={book.status} /> : null}
        </div>
        {book.freeShipping ? <FreeShippingTag className="mt-2" /> : null}
      </div>
    </article>
  );
}
