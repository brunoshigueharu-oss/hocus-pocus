"use client";

import { useEffect, useRef, useState } from "react";

import { useCarousel } from "@/components/ui/carousel";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

/**
 * Faixas do kit em sequência: cada uma toca inteira, do começo ao fim, e só
 * então entra a próxima com crossfade — o banner apresenta todos os livros da
 * oferta sem cortar nenhum close-up no meio. Ao fim da última, o
 * carousel passa para o próximo combo e a sequência recomeça da primeira.
 *
 * Não usa `LazyVideo` porque aqui há vários `<video>` na mesma posição: o
 * observer daquele componente veria todos como visíveis e mandaria tocar
 * todos juntos — exatamente a decodificação em paralelo que ele existe para
 * evitar. A mesma ideia continua valendo, só que coordenada por um observer
 * só (`useInView`): o `src` de um vídeo só entra no DOM na vez dele (e na do anterior, pra
 * dar tempo de bufferizar), e fora da tela tudo pausa. São 4,5 MB por faixa,
 * então baixar as quatro de um combo de uma vez custaria caro.
 */
export function ComboVideoRotator({
  srcs,
  slideIndex,
}: {
  srcs: readonly string[];
  /** Posição deste banner no carousel de combos. */
  slideIndex: number;
}) {
  const { api } = useCarousel();
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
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

  const activeIndex = step % srcs.length;

  // A faixa da vez e a seguinte: o `src` do próximo entra com um ciclo de
  // antecedência para ele já estar bufferizado na hora da troca. Depois de
  // uma volta completa, `step` já passou de todos os índices e nenhum vídeo
  // volta a ser descarregado.
  const isLoaded = (index: number) => hasBeenInView && index <= step + 1;

  // Chamado no `ended` da faixa em cena. Ela volta pro zero já aqui, pausada
  // e invisível, para abrir inteira na próxima volta do rodízio.
  const handleVideoEnded = (index: number) => {
    if (index !== activeIndex) return;

    const video = videoRefs.current[index];
    if (video) video.currentTime = 0;

    // Só o slide em cena avança o carousel: um banner que ainda estivesse
    // terminando uma faixa fora de vista não pode arrastar o slide atual.
    if (index === srcs.length - 1 && api?.selectedScrollSnap() === slideIndex) {
      api.scrollNext();
    }
    setStep((current) => current + 1);
  };

  // Só a faixa em cena toca; as outras ficam pausadas. Uma faixa que saiu de
  // cena no meio (o banner rolou pra fora da tela) retoma de onde parou.
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;

      if (index === activeIndex && isInView) {
        // `play()` rejeita com a aba em background ou autoplay bloqueado.
        // Nada a fazer: o vídeo é decorativo.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    // `step` (e não só `activeIndex`) porque, com uma faixa só, o índice
    // nunca muda e o vídeo precisa voltar a tocar depois do `ended`.
  }, [activeIndex, step, isInView, hasBeenInView]);

  return (
    <div ref={stageRef} className="absolute inset-0">
      {srcs.map((src, index) => (
        <video
          key={src}
          ref={(node) => {
            videoRefs.current[index] = node;
          }}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-700",
            index === activeIndex ? "opacity-100" : "opacity-0",
          )}
          // `preload="none"` enquanto não é a vez: impede o navegador de
          // gastar conexão com um vídeo que talvez nem chegue a aparecer.
          preload={isLoaded(index) ? "auto" : "none"}
          src={isLoaded(index) ? src : undefined}
          // Sem `loop`: é o `ended` que passa a vez para a próxima faixa.
          onEnded={() => handleVideoEnded(index)}
          muted
          playsInline
        />
      ))}
    </div>
  );
}
