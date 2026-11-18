import { LazyVideo } from "@/components/lazy-video";
import type { Book, Locale } from "@/lib/data/schemas";

import { BoxContentsCarousel } from "./box-contents-carousel";

const LABELS: Record<Locale, { heading: string; lightbox: string }> = {
  pt: { heading: "Confira os itens da Caixa", lightbox: "Itens da caixa" },
  en: { heading: "See what comes in the Box", lightbox: "Box contents" },
};

/**
 * "O que vem na caixa": o vídeo da caixa abrindo (quando houver) e o
 * carrossel com os itens em vídeo. Só renderiza quando o título tem
 * `boxContents`.
 */
export function BoxContentsSection({ book }: { book: Book }) {
  const { boxContents } = book;

  if (!boxContents) {
    return null;
  }

  const labels = LABELS[book.locale];

  return (
    <section className="border-t border-border py-20">
      {boxContents.openingVideoSrc ? (
        <div className="mx-auto mb-12 max-w-2xl overflow-hidden rounded-2xl px-4 sm:px-6">
          <LazyVideo
            className="h-full w-full object-cover"
            src={boxContents.openingVideoSrc}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      ) : null}

      <h2 className="mx-auto mb-8 max-w-6xl px-4 text-center font-display text-2xl text-foreground sm:px-6 sm:text-3xl">
        {labels.heading}
      </h2>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <BoxContentsCarousel items={boxContents.items} lightboxLabel={labels.lightbox} />
      </div>
    </section>
  );
}
