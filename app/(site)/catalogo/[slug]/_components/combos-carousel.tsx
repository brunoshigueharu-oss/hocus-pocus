"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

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
  /** O banner já renderizado no servidor (`ComboBanner`). */
  content: ReactNode;
};

/** Quanto tempo um combo sem faixa (ou cuja faixa não toca) fica em cena
 *  antes de o carousel passar para o próximo. */
const COMBO_STATIC_SLIDE_MS = 5000;

/** Por quanto tempo, depois de o carousel trocar de combo sozinho, um clique
 *  no slide é ignorado: é o tempo de o combo novo deslizar para o lugar. */
const AUTO_ADVANCE_CLICK_GUARD_MS = 600;

type ComboSlideControls = {
  /** O conteúdo do slide terminou. Só avança se este slide estiver em cena. */
  onFinished: () => void;
  /** O conteúdo assume o avanço (`true`) ou o devolve ao timer (`false`). */
  setIsSelfAdvancing: (isSelfAdvancing: boolean) => void;
};

const ComboSlideContext = createContext<ComboSlideControls | null>(null);

/**
 * Para o conteúdo de um slide que sabe quando acabou — o rodízio de faixas
 * do kit (`ComboVideoRotator`). Enquanto `isSelfAdvancing`, o carousel espera
 * o `onFinished` devolvido aqui em vez do timer de slide parado; quando vira
 * `false` (o vídeo não toca: autoplay bloqueado, arquivo com erro), o slide
 * volta ao timer e o carousel não fica preso esperando um fim que não vem.
 */
export function useComboSlideAdvance(isSelfAdvancing: boolean): () => void {
  const controls = use(ComboSlideContext);
  if (!controls) {
    throw new Error("useComboSlideAdvance precisa estar dentro de um slide do CombosCarousel");
  }
  const { onFinished, setIsSelfAdvancing } = controls;

  useEffect(() => {
    if (!isSelfAdvancing) return;
    setIsSelfAdvancing(true);
    return () => setIsSelfAdvancing(false);
  }, [isSelfAdvancing, setIsSelfAdvancing]);

  return onFinished;
}

/**
 * Casca de cliente da seção de combos — o embla
 * (`components/ui/carousel.tsx`) com as setas e o avanço automático. Os
 * banners chegam prontos do servidor.
 *
 * As duas regras do avanço moram aqui:
 * - slide parado (sem faixa, ou com faixa que não toca) passa depois de
 *   `COMBO_STATIC_SLIDE_MS`;
 * - slide com faixa passa quando ela avisa que acabou
 *   (`useComboSlideAdvance`) — e só se for o slide em cena: um banner que
 *   ainda terminasse uma faixa fora de vista não pode arrastar o atual.
 *
 * O avanço para enquanto o mouse ou o foco do teclado estão no carousel: o
 * botão de compra fica no mesmo lugar em todos os slides, e um combo que
 * trocasse sozinho na hora do clique poria o outro no carrinho. Só mouse e
 * teclado: no toque não há ponteiro parado em cima, e o foco deixado por um
 * clique não conta (senão o carousel nunca mais avançaria depois dele).
 *
 * No toque, quem protege é a guarda do clique: o toque que chega logo depois
 * de uma troca automática (`AUTO_ADVANCE_CLICK_GUARD_MS`) mirava o combo que
 * acabou de sair, e é ignorado em vez de comprar o que entrou.
 *
 * Sem o plugin de autoplay do embla: com delay fixo ele trocava de combo no
 * meio de uma faixa.
 */
export function CombosCarousel({ slides }: { slides: readonly CombosCarouselSlide[] }) {
  const [api, setApi] = useState<CarouselApi>();
  const selectedIndex = useCarouselSelectedIndex(api);
  const [isHovered, setIsHovered] = useState(false);
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);
  const canAdvance = slides.length > 1 && !isHovered && !hasKeyboardFocus;
  const lastAutoAdvanceAt = useRef(Number.NEGATIVE_INFINITY);
  const advance = useCallback(() => {
    lastAutoAdvanceAt.current = performance.now();
    api?.scrollNext();
  }, [api]);

  function handleClickCapture(event: MouseEvent) {
    if (performance.now() - lastAutoAdvanceAt.current < AUTO_ADVANCE_CLICK_GUARD_MS) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  return (
    <Carousel
      opts={{ loop: slides.length > 1 }}
      setApi={setApi}
      className="w-full"
      onClickCapture={handleClickCapture}
      onPointerEnter={(event) => setIsHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={(event) => setHasKeyboardFocus(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false);
      }}
    >
      <CarouselContent>
        {slides.map((slide, index) => (
          <CarouselItem key={slide.key}>
            <ComboSlide isSelected={index === selectedIndex} onAdvance={canAdvance ? advance : undefined}>
              {slide.content}
            </ComboSlide>
          </CarouselItem>
        ))}
      </CarouselContent>

      {slides.length > 1 ? (
        <>
          <CarouselPrevious className="left-4" />
          <CarouselNext className="right-4" />
        </>
      ) : null}
    </Carousel>
  );
}

/** Um slide: aplica as duas regras do avanço ao seu conteúdo. Sem
 *  `onAdvance` (combo único, ou avanço em pausa), nada avança. */
function ComboSlide({
  isSelected,
  onAdvance,
  children,
}: {
  isSelected: boolean;
  onAdvance?: () => void;
  children: ReactNode;
}) {
  const [isSelfAdvancing, setIsSelfAdvancing] = useState(false);

  useEffect(() => {
    if (!isSelected || isSelfAdvancing || !onAdvance) return;

    const timer = setTimeout(onAdvance, COMBO_STATIC_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [isSelected, isSelfAdvancing, onAdvance]);

  const controls = useMemo<ComboSlideControls>(
    () => ({
      onFinished: () => {
        if (isSelected) onAdvance?.();
      },
      setIsSelfAdvancing,
    }),
    [isSelected, onAdvance],
  );

  return <ComboSlideContext value={controls}>{children}</ComboSlideContext>;
}
