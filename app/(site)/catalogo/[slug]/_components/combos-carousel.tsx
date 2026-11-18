"use client";

import { useEffect, useState, type ReactNode } from "react";

import { useCarouselSelectedIndex } from "@/components/snap-carousel";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

export type CombosCarouselSlide = {
  key: string;
  /** O banner tem faixas de vídeo — é ele quem pede o próximo slide. */
  hasVideo: boolean;
  /** O banner já renderizado no servidor (`ComboBanner`). */
  content: ReactNode;
};

/** Quanto tempo um combo sem faixa fica em cena
 *  antes de o carousel passar para o próximo. */
const COMBO_STATIC_SLIDE_MS = 5000;

/**
 * Casca de cliente da seção de combos — só o embla
 * (`components/ui/carousel.tsx`), para as setas e o avanço automático. Os
 * banners chegam prontos do servidor.
 *
 * Sem o plugin de autoplay do embla: com delay fixo ele trocava de combo no
 * meio de uma faixa. Quem pede o próximo slide é o próprio banner, quando a
 * última faixa do kit termina (ver `ComboVideoRotator`); aqui só se cuida do
 * banner que não tem faixa nenhuma.
 */
export function CombosCarousel({ slides }: { slides: readonly CombosCarouselSlide[] }) {
  const [api, setApi] = useState<CarouselApi>();
  const selectedIndex = useCarouselSelectedIndex(api);
  const hasMultipleSlides = slides.length > 1;

  // Combo sem nenhuma faixa no kit não tem `ended` pra esperar: fica em cena
  // o tempo de um slide comum.
  const isStaticSlide = !slides[selectedIndex]?.hasVideo;
  useEffect(() => {
    if (!api || !isStaticSlide || !hasMultipleSlides) return;

    const timer = setTimeout(() => api.scrollNext(), COMBO_STATIC_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [api, selectedIndex, isStaticSlide, hasMultipleSlides]);

  return (
    <Carousel opts={{ loop: hasMultipleSlides }} setApi={setApi} className="w-full">
      <CarouselContent>
        {slides.map((slide) => (
          <CarouselItem key={slide.key}>{slide.content}</CarouselItem>
        ))}
      </CarouselContent>

      {hasMultipleSlides ? (
        <>
          <CarouselPrevious className="left-4" />
          <CarouselNext className="right-4" />
        </>
      ) : null}
    </Carousel>
  );
}
