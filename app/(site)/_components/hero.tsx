"use client";

import { useEffect, useState, type FocusEvent } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { CarouselDots } from "@/components/carousel-dots";
import type { HomeBanner } from "@/lib/data/schemas";
import { useSlideWindow } from "../_lib/use-slide-window";
import { useSwipeNavigation } from "../_lib/use-swipe-navigation";
import { HeroBannerVideo } from "./hero-banner-video";

const CAROUSEL_ARROW_CLASSNAME =
  "absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/8 text-white backdrop-blur-[10px] transition-colors hover:bg-white/16 lg:size-12";

/** Tempo padrão de cada banner na tela antes de o carrossel avançar sozinho.
 * Um banner pode pedir outro (`autoplayDelayMs`), como a arte com texto longo. */
const DEFAULT_AUTOPLAY_DELAY_MS = 4000;

type HeroProps = {
  banners: readonly HomeBanner[];
};

/**
 * Hero da Home = carrossel de vídeos em faixa cheia (mudo/loop/autoplay),
 * sem texto sobreposto. Cada vídeo é um link para o destino do banner
 * (página do livro ou `/campanhas`). Anda sozinho a cada 4 s (ou no tempo
 * próprio do banner, `autoplayDelayMs`) e também por setas, bolinhas ou swipe
 * (toque) — em todos os casos o banner novo entra deslizando pela borda
 * (`useSlideWindow`).
 *
 * O banner não troca sozinho enquanto o foco do teclado está dentro — o
 * destino do link não pode mudar debaixo de quem está prestes a acioná-lo. O
 * mouse em cima não segura a troca. `prefers-reduced-motion` não para o carrossel: os
 * vídeos do site tocam sempre (ver `components/lazy-video.tsx`).
 */
export function Hero({ banners }: HeroProps) {
  const total = banners.length;
  const hasMultipleBanners = total > 1;
  const { activeIndex, slides, goTo, markStarted } = useSlideWindow(total);
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);
  // Swipe só para toque/caneta — mouse já tem as setas.
  const swipeHandlers = useSwipeNavigation(
    (step) => goTo(activeIndex + step, step),
    hasMultipleBanners,
  );

  // Avanço automático. O efeito roda de novo a cada troca de banner, então
  // navegar na mão (setas, bolinhas ou swipe) reinicia a contagem em vez de
  // deixar o slide recém-escolhido sair no meio do tempo do anterior.
  useEffect(() => {
    if (total < 2 || hasKeyboardFocus) return;

    const delay = banners[activeIndex].autoplayDelayMs ?? DEFAULT_AUTOPLAY_DELAY_MS;
    const timer = window.setTimeout(() => goTo(activeIndex + 1, 1), delay);
    return () => window.clearTimeout(timer);
  }, [activeIndex, banners, goTo, hasKeyboardFocus, total]);

  if (total === 0) return null;

  const banner = banners[activeIndex];

  function handleFocus(event: FocusEvent<HTMLElement>) {
    // Só foco de teclado segura o carrossel: no clique de mouse o botão
    // também recebe foco (Chrome), e aí a troca ficaria parada até a pessoa
    // clicar fora da faixa. Pelo mesmo motivo o foco de mouse solta o que o
    // teclado segurou: clicar numa seta depois de chegar por Tab não tira o
    // foco da faixa, e o `handleBlur` não teria como soltar.
    setHasKeyboardFocus(event.target.matches(":focus-visible"));
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false);
  }

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="group/hero relative overflow-hidden bg-background"
    >
      {/* `touch-pan-y`: o navegador só assume o arrasto vertical (scroll da
          página); o horizontal chega aos handlers como swipe. */}
      <Link
        href={banner.href}
        aria-label={`Ver ${banner.label}`}
        {...swipeHandlers}
        className="relative block aspect-square w-full touch-pan-y touch-pinch-zoom sm:aspect-[1785/650]"
      >
        {slides.map(([index, offset]) => (
          <HeroBannerVideo
            key={banners[index].videoSrc}
            banner={banners[index]}
            offset={offset}
            isActive={index === activeIndex}
            onPlaying={markStarted}
          />
        ))}
      </Link>

      {hasMultipleBanners && (
        <>
          <button
            type="button"
            aria-label="Slide anterior"
            onClick={() => goTo(activeIndex - 1, -1)}
            className={cn(CAROUSEL_ARROW_CLASSNAME, "left-3 lg:left-10")}
          >
            <ChevronLeft className="size-4 lg:size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Próximo slide"
            onClick={() => goTo(activeIndex + 1, 1)}
            className={cn(CAROUSEL_ARROW_CLASSNAME, "right-3 lg:right-10")}
          >
            <ChevronRight className="size-4 lg:size-5" aria-hidden="true" />
          </button>

          {/* A fileira ocupa a largura toda só pra centralizar as bolinhas.
              `pointer-events-none` nela devolve ao Link do banner o clique
              nas laterais vazias. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <CarouselDots
              tone="media"
              count={banners.length}
              activeIndex={activeIndex}
              onSelect={(index) => goTo(index, index > activeIndex ? 1 : -1)}
              getLabel={(index) => `Ir para banner ${index + 1}`}
              className="pointer-events-auto"
            />
          </div>
        </>
      )}
    </section>
  );
}
