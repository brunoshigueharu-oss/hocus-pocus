"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { Pause, Play } from "lucide-react";

import { getBackVideoStyle } from "@/lib/cover-video-frame";
import type { CoverVideo } from "@/lib/data/schemas";
import { useCoverFaceSync } from "@/lib/use-cover-face-sync";
import { cn } from "@/lib/utils";
import { BookCoverPlaceholder } from "./book-cover-placeholder";
import { MediaControlButton } from "./media-control-button";

/**
 * Como o vídeo de capa se comporta:
 * - `hover` (padrão): miniatura de grade (catálogo, relacionados, estante).
 *   Parada num frame de repouso, toca só quando quem a envolve chama
 *   `play()` — dezenas de capas em autoplay simultâneo é o que deixava essas
 *   páginas pesadas.
 * - `autoplay`: o destaque grande do hero. Toca em loop e ganha o botão de
 *   pausar/reproduzir.
 * - `still`: congelada no frame frontal, nunca toca. Usa onde a capa é só
 *   referência visual de um item numa lista (o que vem no kit, nos combos).
 */
type BookCoverMode = "hover" | "autoplay" | "still";

type BookCoverProps = {
  title: string;
  /** Descrição da capa real — vira o rótulo acessível do card. */
  alt: string;
  size?: "sm" | "lg";
  className?: string;
  /** Vídeo de capa do título (`Book.coverVideo`). Sem ele, placeholder em CSS. */
  video?: CoverVideo;
  mode?: BookCoverMode;
  /** Monta o verso (`video.back`) empilhado sobre a frente. Quem decide
   *  quando montar e quando virar é quem envolve o componente
   *  (book-cover-flip.tsx), não o BookCover. `alt` substitui o rótulo
   *  acessível enquanto o verso está à mostra. */
  backFace?: { isShown: boolean; alt: string };
  /** Controle extra exibido ao lado do botão de pausar (ex.: virar a capa). */
  extraControl?: ReactNode;
};

/** Métodos expostos por ref para iniciar/parar o vídeo no hover.
 *
 *  O BookCover nunca decide sozinho quando tocar: quem o envolve (o card, o
 *  carrossel de combos) é quem detecta o hover e chama isso. Não dá pra deixar
 *  o próprio BookCover escutar mouseenter/mouseleave no seu quadro — em cards
 *  com link esticado (`after:inset-0`, ver components/book-card.tsx) esse
 *  link fica por cima do vídeo na pilha de empilhamento e o quadro nunca
 *  chegaria a receber o evento; centralizar o controle aqui evita ter dois
 *  caminhos (um deles morto, dependendo de quem envolve o componente). */
export type BookCoverHandle = {
  play: () => void;
  pause: () => void;
};

// Frame mínimo (não 0) para o navegador decodificar e exibir uma imagem de
// repouso em vez de um retângulo preto quando o vídeo não está tocando.
const REST_FRAME_TIME = 0.01;

// Frame de repouso do modo `still`: o ponto do giro em que o livro encara a
// câmera de frente, com a capa inteira legível. Vale para todas as faixas de
// capa — todas saem do mesmo render de 200 frames a 24 fps (ver a skill
// `preparar-video-capa`), cuja pose frontal é o frame 53 (≈ 2,2 s). Os
// arquivos têm keyframe a cada 0,5 s, então o seek até aqui decodifica só os
// poucos frames depois de 2 s.
const FRONT_FRAME_TIME = 2.22;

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

/**
 * Capa do livro: vídeo de preview quando disponível, senão placeholder em CSS.
 *
 * Nem todo título ainda tem vídeo de capa enviado pela editora (ver
 * `coverVideo` em lib/data/schemas.ts); nesses casos mantém o placeholder
 * (painel branco, moldura interna, selo) que já cobria a ausência de
 * qualquer asset de capa.
 *
 * Hover/foco dá um leve zoom (não desloca o card): o quadro externo fica fixo
 * e só o conteúdo interno escala, contido pelo `overflow-hidden`. Depende do
 * `group` do card pai (ver components/book-card.tsx).
 */
export const BookCover = forwardRef<BookCoverHandle, BookCoverProps>(function BookCover(
  { title, alt, size = "sm", className, video, mode = "hover", backFace, extraControl },
  ref,
) {
  const isLarge = size === "lg";
  const videoRef = useRef<HTMLVideoElement>(null);
  const backVideoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isBackReady, setIsBackReady] = useState(false);
  const frozenFrameRef = useRef<HTMLCanvasElement>(null);
  const [isFrozen, setIsFrozen] = useState(false);

  const back = backFace ? video?.back : undefined;
  const isShowingBack = useCoverFaceSync(videoRef, backVideoRef, {
    isBackReady,
    showBack: backFace?.isShown ?? false,
    phase: back?.phase,
  });

  const playsOnHover = mode === "hover";
  const isStill = mode === "still";
  // Nos dois modos em que o vídeo não toca sozinho, ele precisa ser levado na
  // mão até um frame decodificável — senão fica no frame 0, que o navegador
  // mostra como retângulo preto/vazio.
  const restFrameTime = isStill ? FRONT_FRAME_TIME : REST_FRAME_TIME;
  const hasRestFrame = mode !== "autoplay";

  // Frente e verso tocam empilhados enquanto os dois existem, então o controle
  // manual vale para os dois — senão virar a capa depois de pausar traria um
  // vídeo tocando de volta.
  function handleToggle() {
    const front = videoRef.current;
    if (!front) return;
    const shouldPlay = front.paused;
    for (const current of [front, backVideoRef.current]) {
      if (!current) continue;
      if (shouldPlay) {
        current.play();
      } else {
        current.pause();
      }
    }
  }

  function handleLoadedMetadata(event: SyntheticEvent<HTMLVideoElement>) {
    if (!hasRestFrame) return;
    event.currentTarget.currentTime = restFrameTime;
  }

  // Cobre o vídeo já em cache do navegador: nesse caso o evento nativo
  // `loadedmetadata` dispara assim que a tag é parseada, antes da hidratação
  // anexar `onLoadedMetadata` — o evento se perde e a capa trava no frame 0
  // (preto/em branco). No mount, se o readyState já indica metadata
  // carregado, aplica o frame de repouso direto, sem depender do evento.
  useEffect(() => {
    const front = videoRef.current;
    if (!hasRestFrame || !front) return;
    if (front.readyState >= HTMLMediaElement.HAVE_METADATA) {
      front.currentTime = restFrameTime;
    }
  }, [hasRestFrame, restFrameTime]);

  useImperativeHandle(ref, () => ({
    play: () => {
      if (!playsOnHover) return;
      // `play()` rejeita quando o mouse sai antes de o vídeo começar (o
      // `pause()` abaixo interrompe o pedido). Nada a fazer: é o esperado.
      videoRef.current?.play().catch(() => {});
    },
    // Só pausa — sem voltar ao frame de repouso. Resetar aqui fazia a capa
    // "recomeçar" a cada hover, denunciando que é um vídeo; o efeito 3D
    // pretendido é a capa congelar exatamente onde o mouse saiu.
    pause: () => {
      const front = videoRef.current;
      if (!playsOnHover || !front) return;
      freezeFrame(front);
      front.pause();
    },
  }));

  // O Safari deixa em branco o vídeo pausado depois de ter tocado (o quadro
  // de repouso do carregamento ele mostra; o de depois do `pause()`, não).
  // Então quem segura a imagem da capa parada não é o <video>: o quadro em
  // que o mouse saiu é copiado para um <canvas> por cima dele, que some de
  // novo quando o vídeo volta a tocar de fato (`onPlaying`).
  function freezeFrame(front: HTMLVideoElement) {
    const canvas = frozenFrameRef.current;
    // Sem dimensões ainda não há quadro decodificado para copiar.
    if (!canvas || front.videoWidth === 0) return;
    canvas.width = front.videoWidth;
    canvas.height = front.videoHeight;
    canvas.getContext("2d")?.drawImage(front, 0, 0);
    setIsFrozen(true);
  }

  const hasVideoBleed = Boolean(video) && !isLarge;
  const videoClassName = cn(
    "absolute inset-0 size-full transition-opacity duration-500",
    video?.fit === "contain" ? "object-contain" : "object-cover",
  );
  const hasControls = Boolean(video) && (mode === "autoplay" || Boolean(extraControl));

  return (
    <div className={cn("group/cover relative aspect-3/4", className)}>
      <div
        role="img"
        aria-label={isShowingBack && backFace ? backFace.alt : alt}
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
            {video ? (
              <>
                <video
                  ref={videoRef}
                  aria-hidden="true"
                  className={cn(videoClassName, isShowingBack && "opacity-0")}
                  src={video.src}
                  autoPlay={!hasRestFrame}
                  loop={!isStill}
                  muted
                  playsInline
                  preload={hasRestFrame ? "metadata" : "auto"}
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={() => setIsPlaying(true)}
                  onPlaying={() => setIsFrozen(false)}
                  onPause={() => setIsPlaying(false)}
                />
                {playsOnHover ? (
                  <canvas
                    ref={frozenFrameRef}
                    aria-hidden="true"
                    className={cn(videoClassName, !isFrozen && "invisible")}
                  />
                ) : null}
                {back ? (
                  <video
                    ref={backVideoRef}
                    aria-hidden="true"
                    className={videoClassName}
                    style={getBackVideoStyle(isShowingBack, back.offsetY, back.scale)}
                    src={back.src}
                    // Monta já tocando só se a frente também estiver — o verso
                    // só entra na árvore depois do primeiro clique, e nesse
                    // ponto o usuário pode já ter pausado a capa.
                    autoPlay={!hasRestFrame && isPlaying}
                    loop={!isStill}
                    muted
                    playsInline
                    preload={hasRestFrame ? "metadata" : "auto"}
                    onLoadedMetadata={handleLoadedMetadata}
                    onLoadedData={() => setIsBackReady(true)}
                  />
                ) : null}
              </>
            ) : (
              <BookCoverPlaceholder title={title} isLarge={isLarge} />
            )}
          </div>
        </div>
      </div>

      {hasControls ? (
        // Canto superior direito, não o centro do quadro: no centro o botão
        // caía em cima da ilustração da capa (o "P" de PLANT, no giro de
        // Mr. Plant) — no canto os controles ficam sobre a margem em volta do
        // livro, sem disputar espaço com o próprio objeto que exibem.
        <div className="absolute right-1 top-3 z-10 flex items-center gap-1">
          {extraControl}
          {mode === "autoplay" ? (
            <MediaControlButton
              onClick={handleToggle}
              aria-label={isPlaying ? "Pausar vídeo" : "Reproduzir vídeo"}
              className="group-hover/cover:opacity-80"
            >
              {isPlaying ? (
                <Pause className="size-3.5 fill-current" />
              ) : (
                <Play className="size-3.5 fill-current" />
              )}
            </MediaControlButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
