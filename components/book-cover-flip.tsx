"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

import type { Book, Locale } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";
import { BookCover } from "./book-cover";
import { MediaControlButton } from "./media-control-button";

const LABELS: Record<
  Locale,
  {
    showBack: string;
    showFront: string;
    backAlt: (title: string) => string;
  }
> = {
  pt: {
    showBack: "Ver a parte de trás",
    showFront: "Ver a frente",
    backAlt: (title) => `Contracapa de ${title}`,
  },
  en: {
    showBack: "See the back",
    showFront: "See the front",
    backAlt: (title) => `Back cover of ${title}`,
  },
};

/**
 * Capa em destaque com o botão de virar o exemplar.
 *
 * Vive onde o livro é o objeto em destaque da página: o hero do catálogo e as
 * duas vitrines de `/campanhas` (o título da campanha e a edição especial). No
 * card do catálogo a capa segue sendo só a frente — ali ela é miniatura de uma
 * grade, e o giro é conteúdo de detalhe do título (ver `coverVideo.back` em
 * lib/data/schemas.ts). Sem esse asset no título, o componente renderiza a
 * mesma capa de sempre, sem botão.
 *
 * O botão é só ícone, no mesmo disco translúcido do botão de pausar e ao lado
 * dele, no canto superior direito do quadro: os dois controles da mídia ficam
 * juntos e fora da ilustração. A pílula com texto no canto de baixo pesava
 * mais que a mídia que comanda — o texto segue no `aria-label` e no tooltip.
 *
 * O verso só é montado no BookCover depois do primeiro clique: é um arquivo
 * do mesmo peso do vídeo de capa (~5 MB), e quem não virar o livro não deve
 * pagar o download dele ao abrir a página. Depois disso a tag fica montada,
 * então virar de novo é instantâneo e não reinicia o loop.
 *
 * Quem cuida de as duas faces chegarem na mesma pose e no mesmo tamanho é o
 * BookCover (`useCoverFaceSync`) junto com o `coverVideo.back.scale` do
 * título — aqui só se decide quando virar.
 */
export function BookCoverFlip({ book }: { book: Book }) {
  const [showBack, setShowBack] = useState(false);
  const [hasFlipped, setHasFlipped] = useState(false);
  const labels = LABELS[book.locale];

  const canFlip = Boolean(book.coverVideo?.back);

  function handleFlip() {
    setHasFlipped(true);
    setShowBack((prev) => !prev);
  }

  return (
    <BookCover
      title={book.title}
      alt={book.coverAlt}
      video={book.coverVideo}
      mode="autoplay"
      backFace={hasFlipped ? { isShown: showBack, alt: labels.backAlt(book.title) } : undefined}
      size="lg"
      className="w-full"
      extraControl={
        canFlip ? (
          <MediaControlButton
            onClick={handleFlip}
            aria-label={showBack ? labels.showFront : labels.showBack}
            title={showBack ? labels.showFront : labels.showBack}
            className="group-hover/cover:opacity-80"
          >
            {/* Mesmo tamanho do ícone de pausar; o traço mais grosso compensa
                o Pause ser preenchido e este só contorno. */}
            <RotateCcw
              aria-hidden="true"
              strokeWidth={3}
              className={cn("size-3.5 transition-transform duration-500", showBack && "-scale-x-100")}
            />
          </MediaControlButton>
        ) : null
      }
    />
  );
}
