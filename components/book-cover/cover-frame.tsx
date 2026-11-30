import type { ReactNode } from "react";

import type { CoverVideo } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

import { BookCoverPlaceholder } from "./book-cover-placeholder";

// Sangria lateral das miniaturas com vídeo, em % da largura do card. Sem
// folga extra o zoom de hover (scale-105 abaixo) empurra a capa para fora e
// corta o livro — em vez de parecer um "3D" da capa, parece um vídeo cortado.
//
// A caixa de recorte (overflow-hidden) sangra 7% para cada lado além do card;
// o quadro interno fica recuado de volta ao tamanho original dentro dela
// (7 de 114 da largura sangrada) — então o enquadramento em repouso não
// muda, só ganha margem de manobra para o hover não cortar o livro. O
// espaçamento maior do grid do catálogo absorve essa sangria.
//
// São classes literais (o scanner do Tailwind não enxerga nome montado): os
// dois números abaixo andam juntos.
const BLEED_CLIP_CLASS = "-inset-x-[7%]";
const BLEED_FRAME_CLASS = "inset-x-[calc(7/114*100%)]";

/** Classe dos `<video>` (e do canvas de quadro congelado) dentro do quadro. */
export function getCoverMediaClassName(video: CoverVideo): string {
  return cn(
    "absolute inset-0 size-full transition-opacity duration-500",
    video.fit === "contain" ? "object-contain" : "object-cover",
  );
}

type CoverFrameProps = {
  title: string;
  /** Rótulo acessível do quadro: a descrição da face que está à mostra. */
  alt: string;
  /** Vídeo de capa do título (`Book.coverVideo`). Sem ele, placeholder em CSS. */
  video?: CoverVideo;
  /** `lg` é a capa em destaque: sem sangria e com o placeholder maior. */
  size?: "sm" | "lg";
  className?: string;
  /** A mídia do quadro — só chamada quando o título tem `video`. */
  children: (video: CoverVideo) => ReactNode;
  /** Controles no canto do quadro (pausar, virar a capa). */
  controls?: ReactNode;
};

/**
 * Casca comum de toda capa de livro: o quadro 3:4 com o rótulo acessível, a
 * sangria das miniaturas, o zoom por título (`coverVideo.scale`), a camada do
 * zoom de hover, o placeholder de quem ainda não tem vídeo e o canto dos
 * controles. A mídia é de quem usa — cada uma tem um chamador só:
 * `HoverCoverVideo` (card do catálogo), `StillCoverVideo` (linha do combo) e
 * a capa em destaque (`book-cover-flip.tsx`).
 *
 * Nem todo título ainda tem vídeo de capa enviado pela editora (ver
 * `coverVideo` em lib/data/schemas.ts); nesses casos fica o placeholder
 * (painel branco, moldura interna, selo) que já cobria a ausência de
 * qualquer asset de capa.
 *
 * Hover/foco dá um leve zoom (não desloca o card): o quadro externo fica fixo
 * e só o conteúdo interno escala, contido pelo `overflow-hidden`. Depende do
 * `group` de quem envolve a capa (ver components/book-card.tsx). A camada do
 * zoom fica sempre montada, com a mídia dentro: no Safari, o vídeo pausado
 * depois do hover só segue visível numa camada estável (ver
 * `HoverCoverVideo`).
 */
export function CoverFrame({
  title,
  alt,
  video,
  size = "sm",
  className,
  children,
  controls,
}: CoverFrameProps) {
  const isLarge = size === "lg";
  const hasVideoBleed = Boolean(video) && !isLarge;

  return (
    <div className={cn("group/cover relative aspect-3/4", className)}>
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "absolute inset-y-0 overflow-hidden rounded-lg bg-white",
          hasVideoBleed ? BLEED_CLIP_CLASS : "inset-x-0",
        )}
      >
        <div
          className={cn("absolute inset-y-0", hasVideoBleed ? BLEED_FRAME_CLASS : "inset-x-0")}
          // Zoom por título (`coverVideo.scale`): valor de dado, não de design.
          style={video?.scale ? { transform: `scale(${video.scale})` } : undefined}
        >
          <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105 group-focus-within:scale-105">
            {video ? children(video) : <BookCoverPlaceholder title={title} isLarge={isLarge} />}
          </div>
        </div>
      </div>

      {controls ? (
        // Canto superior direito, não o centro do quadro: no centro o botão
        // caía em cima da ilustração da capa (o "P" de PLANT, no giro de
        // Mr. Plant) — no canto os controles ficam sobre a margem em volta do
        // livro, sem disputar espaço com o próprio objeto que exibem.
        <div className="absolute right-1 top-3 z-10 flex items-center gap-1">{controls}</div>
      ) : null}
    </div>
  );
}
