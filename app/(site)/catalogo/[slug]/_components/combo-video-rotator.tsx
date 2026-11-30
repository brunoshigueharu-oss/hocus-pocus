"use client";

import { useRef, useState, type SyntheticEvent } from "react";

import { useInView } from "@/lib/use-in-view";
import { usePlayback } from "@/lib/use-playback";
import { cn } from "@/lib/utils";

import { useComboSlideAdvance } from "./combos-carousel";

/**
 * Faixas do kit em sequência: cada uma toca inteira, do começo ao fim, e só
 * então entra a próxima com crossfade — o banner apresenta todos os livros da
 * oferta sem cortar nenhum close-up no meio. Ao fim da última, avisa o
 * `CombosCarousel` (`useComboSlideAdvance`), que passa para o próximo combo,
 * e a sequência recomeça da primeira.
 *
 * Se a faixa não toca (autoplay bloqueado pelo Modo Pouca Energia do iOS,
 * arquivo com erro), o rodízio devolve o avanço ao carousel, que trata o
 * banner como slide parado — senão ele ficaria esperando um fim que não vem.
 *
 * Não usa `LazyVideo` porque aqui há vários `<video>` na mesma posição: o
 * observer daquele componente veria todos como visíveis e mandaria tocar
 * todos juntos — exatamente a decodificação em paralelo que ele existe para
 * evitar. A mesma ideia continua valendo, só que coordenada por um observer
 * só (`useInView`): o `src` de um vídeo só entra no DOM na vez dele (e na do
 * anterior, pra dar tempo de bufferizar), e fora da tela tudo pausa. São
 * 4,5 MB por faixa, então baixar as quatro de um combo de uma vez custaria
 * caro.
 */
export function ComboVideoRotator({ srcs }: { srcs: readonly string[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  // Os slides parados do embla ficam fora do `overflow-hidden` do carousel,
  // então o observer já devolve `false` pra eles — é isso que impede o combo
  // fora de cena de baixar as faixas dele. A margem dá só a antecedência de
  // um quarto de tela para a faixa do slide ativo.
  //
  // `hasBeenInView` não volta atrás: tirar o `src` de um vídeo que saiu da
  // tela descartaria o buffer de uma faixa que vai reaparecer na próxima
  // volta do rodízio.
  const { isInView, hasBeenInView } = useInView(stageRef, { rootMargin: "25%" });
  // Quantas trocas já aconteceram, não o índice: é o contador que diz quais
  // faixas já foram (ou estão prestes a ser) pedidas — ver `isLoaded`.
  const [step, setStep] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);
  const onFinished = useComboSlideAdvance(!hasFailed);

  const activeIndex = step % srcs.length;

  // A faixa da vez e a seguinte: o `src` do próximo entra com um ciclo de
  // antecedência para ele já estar bufferizado na hora da troca. Depois de
  // uma volta completa, `step` já passou de todos os índices e nenhum vídeo
  // volta a ser descarregado.
  const isLoaded = (index: number) => hasBeenInView && index <= step + 1;

  function handleTrackEnded(index: number) {
    if (index !== activeIndex) return;
    if (index === srcs.length - 1) onFinished();
    setStep((current) => current + 1);
  }

  return (
    <div ref={stageRef} className="absolute inset-0">
      {srcs.map((src, index) => (
        <ComboTrack
          key={src}
          src={src}
          isLoaded={isLoaded(index)}
          isActive={index === activeIndex}
          // Só a faixa em cena toca; as outras ficam pausadas. Uma faixa que
          // saiu de cena no meio (o banner rolou pra fora da tela) retoma de
          // onde parou.
          shouldPlay={index === activeIndex && isInView && !hasFailed}
          isOnlyTrack={srcs.length === 1}
          onEnded={() => handleTrackEnded(index)}
          onPlayFailed={() => setHasFailed(true)}
        />
      ))}
    </div>
  );
}

type ComboTrackProps = {
  src: string;
  isLoaded: boolean;
  isActive: boolean;
  shouldPlay: boolean;
  isOnlyTrack: boolean;
  onEnded: () => void;
  onPlayFailed: () => void;
};

/** Uma faixa do rodízio. Sem `loop`: é o `ended` que passa a vez. */
function ComboTrack({
  src,
  isLoaded,
  isActive,
  shouldPlay,
  isOnlyTrack,
  onEnded,
  onPlayFailed,
}: ComboTrackProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  usePlayback(videoRef, shouldPlay, onPlayFailed);

  function handleEnded(event: SyntheticEvent<HTMLVideoElement>) {
    const video = event.currentTarget;
    // Volta pro zero já aqui, pausada e invisível, para abrir inteira na
    // próxima volta do rodízio.
    video.currentTime = 0;
    // Faixa única não tem próxima para assumir a vez: recomeça ela mesma,
    // como um loop que avisa o fim de cada volta. Se o carousel passar para
    // outro combo, a saída de cena a pausa (`usePlayback`) — e a recusa que
    // essa pausa provoca aqui não é falha: a faixa acabou de tocar inteira.
    if (isOnlyTrack && shouldPlay) video.play().catch(() => {});
    onEnded();
  }

  return (
    <video
      ref={videoRef}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 size-full object-cover transition-opacity duration-700",
        isActive ? "opacity-100" : "opacity-0",
      )}
      // `preload="none"` enquanto não é a vez: impede o navegador de gastar
      // conexão com um vídeo que talvez nem chegue a aparecer.
      preload={isLoaded ? "auto" : "none"}
      src={isLoaded ? src : undefined}
      onEnded={handleEnded}
      onError={onPlayFailed}
      muted
      playsInline
    />
  );
}
