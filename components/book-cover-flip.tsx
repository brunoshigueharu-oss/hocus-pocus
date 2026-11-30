"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

import { getBackVideoStyle } from "@/lib/cover-video-frame";
import type { Book } from "@/lib/data/schemas";
import { useCoverFaceSync } from "@/lib/use-cover-face-sync";
import { useVideoStack } from "@/lib/use-video-stack";
import { cn } from "@/lib/utils";

import { CoverFrame, getCoverMediaClassName } from "./book-cover/cover-frame";
import { MediaControlButton } from "./media-control-button";
import { PlayPauseButton } from "./play-pause-button";

const SHOW_BACK_LABEL = "Ver a parte de trás";
const SHOW_FRONT_LABEL = "Ver a frente";

/**
 * Capa em destaque: o vídeo de capa tocando em loop, com o botão de pausar
 * e — quando o título tem `coverVideo.back` — o de virar o exemplar.
 *
 * Vive onde o livro é o objeto em destaque da página: o hero do catálogo e as
 * duas vitrines de `/campanhas` (o título da campanha e a edição especial). No
 * card do catálogo a capa segue sendo só a frente — ali ela é miniatura de uma
 * grade, e o giro é conteúdo de detalhe do título (ver `coverVideo.back` em
 * lib/data/schemas.ts).
 *
 * Os botões são só ícone, no mesmo disco translúcido e lado a lado, no canto
 * superior direito do quadro: os controles da mídia ficam juntos e fora da
 * ilustração. A pílula com texto no canto de baixo pesava mais que a mídia
 * que comanda — o texto segue no `aria-label` e no tooltip.
 *
 * O verso só é montado depois do primeiro clique: é um arquivo do mesmo peso
 * do vídeo de capa (~5 MB), e quem não virar o livro não deve pagar o
 * download dele ao abrir a página. Depois disso a tag fica montada, então
 * virar de novo é instantâneo e não reinicia o loop. Frente e verso tocam
 * empilhados, então pausar vale para os dois (`useVideoStack`) — senão virar
 * a capa depois de pausar traria um vídeo tocando de volta.
 *
 * As duas faces chegam na mesma pose pelo `useCoverFaceSync` e no mesmo
 * enquadramento pelo `getBackVideoStyle` (`coverVideo.back.offsetY`/`scale`).
 */
export function BookCoverFlip({ book }: { book: Book }) {
  const [showBack, setShowBack] = useState(false);
  const [hasFlipped, setHasFlipped] = useState(false);
  const [isBackReady, setIsBackReady] = useState(false);
  const frontRef = useRef<HTMLVideoElement>(null);
  const backRef = useRef<HTMLVideoElement>(null);
  const { isPlaying, toggle } = useVideoStack([frontRef, backRef]);

  const { coverVideo } = book;
  const back = hasFlipped ? coverVideo?.back : undefined;
  const isShowingBack = useCoverFaceSync(frontRef, backRef, {
    isBackReady,
    showBack,
    phase: back?.phase,
  });

  function handleFlip() {
    setHasFlipped(true);
    setShowBack((previous) => !previous);
  }

  const flipLabel = showBack ? SHOW_FRONT_LABEL : SHOW_BACK_LABEL;

  return (
    <CoverFrame
      title={book.title}
      alt={isShowingBack ? `Contracapa de ${book.title}` : book.coverAlt}
      video={coverVideo}
      size="lg"
      className="w-full"
      controls={
        coverVideo ? (
          <>
            {coverVideo.back ? (
              <MediaControlButton
                onClick={handleFlip}
                aria-label={flipLabel}
                title={flipLabel}
                className="group-hover/cover:opacity-80"
              >
                {/* Mesmo tamanho do ícone de pausar; o traço mais grosso
                    compensa o Pause ser preenchido e este só contorno. */}
                <RotateCcw
                  aria-hidden="true"
                  strokeWidth={3}
                  className={cn("size-3.5 transition-transform duration-500", showBack && "-scale-x-100")}
                />
              </MediaControlButton>
            ) : null}
            <PlayPauseButton
              isPlaying={isPlaying}
              onToggle={toggle}
              className="group-hover/cover:opacity-80"
            />
          </>
        ) : null
      }
    >
      {(video) => {
        const mediaClassName = getCoverMediaClassName(video);
        return (
          <>
            <video
              ref={frontRef}
              aria-hidden="true"
              className={cn(mediaClassName, isShowingBack && "opacity-0")}
              src={video.src}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
            />
            {back ? (
              <video
                ref={backRef}
                aria-hidden="true"
                className={mediaClassName}
                style={getBackVideoStyle(isShowingBack, back.offsetY, back.scale)}
                src={back.src}
                // Monta já tocando só se a frente também estiver — o verso só
                // entra na árvore depois do primeiro clique, e nesse ponto o
                // usuário pode já ter pausado a capa.
                autoPlay={isPlaying}
                loop
                muted
                playsInline
                preload="auto"
                onLoadedData={() => setIsBackReady(true)}
              />
            ) : null}
          </>
        );
      }}
    </CoverFrame>
  );
}
