"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";

import { CarouselDots } from "@/components/carousel-dots";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";
import { cn } from "@/lib/utils";

type CarouselOptions = NonNullable<Parameters<NonNullable<CarouselApi>["reInit"]>[0]>;

/** Tween do embla — não é milissegundo, é a constante da simulação de atração
 * (25 é o padrão, a faixa útil vai de 20 a 60). Um fio mais lento que o
 * padrão para o encaixe não ficar seco. */
const SNAP_DURATION = 30;

/**
 * Opções do carrossel infinito com encaixe — o padrão do `SnapCarousel`.
 *
 * `loop` faz a fileira dar a volta e as duas setas já nascem ativas. Só é
 * ligado com mais de um slide porque o embla desliga o loop sozinho (e avisa
 * no console) quando os slides não enchem o viewport.
 *
 * Com snap (sem `dragFree`): todo gesto e toda seta terminam alinhados num
 * slide, que é o que as bolinhas precisam para ter um índice estável.
 *
 * `skipSnaps: true` é o que tira o puxão de volta no fim de cada gesto. O
 * embla só atualiza o índice selecionado quando um scroll termina, nunca
 * durante o arrasto. Com `skipSnaps` no default (`false`), ao soltar um gesto
 * vigoroso ele manda o trilho para um slide adiante **do índice de onde o
 * gesto começou**, e não para onde o gesto levou a fileira — que, num swipe
 * de trackpad, já são dois ou três slides adiante. O trilho ia com o dedo e
 * voltava quase tudo. Com `skipSnaps: true` o destino passa a ser calculado a
 * partir da posição alcançada, então a fileira só acomoda até o slide mais
 * próximo, sem nunca voltar.
 *
 * Com `prefers-reduced-motion` a duração cai para zero: setas, teclado e
 * bolinhas trocam de slide sem animar, sem que cada chamada precise pedir o
 * salto.
 */
export function getSnapLoopOptions(slideCount: number): CarouselOptions {
  return {
    loop: slideCount > 1,
    align: "start",
    skipSnaps: true,
    duration: SNAP_DURATION,
    breakpoints: { [REDUCED_MOTION_QUERY]: { duration: 0 } },
  };
}

/**
 * Índice do slide selecionado de um carrossel embla, sempre em dia — inclusive
 * na montagem (o embla não emite "select" ao inicializar) e depois de um
 * `reInit`.
 */
export function useCarouselSelectedIndex(api: CarouselApi): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );

  return useSyncExternalStore(
    subscribe,
    () => api?.selectedScrollSnap() ?? 0,
    () => 0,
  );
}

/**
 * Sobre o que as setas ficam — mesmo vocabulário de `CarouselDots`: `page` é
 * a seção clara do site (o disco `overlay` do Button, `background/80`),
 * `media` é arte escura, onde aquele disco viraria um branco quase opaco e
 * entra o translúcido claro do Hero (`white/8`, chevron branco).
 */
type ArrowTone = "page" | "media";

/** Disco de 44px das setas de toda fileira do site, apagado no limite. */
const ARROW_CLASSNAME = "size-11 disabled:opacity-40";

const ARROW_TONE_CLASSNAME: Record<ArrowTone, string> = {
  page: "",
  media: "border-white/20 bg-white/8 text-white shadow-none hover:bg-white/16",
};

type SnapCarouselLabels = {
  previous: string;
  next: string;
  /** Rótulo de cada bolinha (ex.: `Ir para página 3`). Sem ele, sem
   *  bolinhas — fileira com `dragFree` para entre dois slides e não tem um
   *  índice estável para mostrar. */
  dot?: (index: number) => string;
};

type SnapCarouselProps<Item> = {
  items: readonly Item[];
  getKey: (item: Item) => string;
  renderItem: (item: Item, index: number) => ReactNode;
  labels: SnapCarouselLabels;
  /** Opções do embla. Padrão: `getSnapLoopOptions(items.length)`. */
  options?: CarouselOptions;
  /** O `api` do embla, para quem comanda a fileira de fora (a galeria da
   *  campanha, ao fechar o visualizador sobre outra página). */
  onApi?: (api: NonNullable<CarouselApi>) => void;
  /** Largura (`basis-*`) e respiro (`pl-*`) de cada slide. */
  itemClassName?: string;
  /** A margem negativa que compensa o respiro dos slides, e o que mais a
   *  fileira pedir (ex.: espaço para a sombra no hover). */
  contentClassName?: string;
  arrowTone?: ArrowTone;
  /** Setas também abaixo do `sm`, e não só gesto. */
  hasMobileArrows?: boolean;
  dotsClassName?: string;
};

/**
 * Fileira horizontal em carrossel embla — a prateleira da Home, a galeria de
 * páginas da campanha e os itens da caixa. É dona do `api`, do índice
 * selecionado, do `WheelGesturesPlugin` (scroll horizontal de trackpad, que
 * o embla não traz de fábrica), das setas (só com mais de um item) e das
 * bolinhas; quem usa diz só o que cada slide mostra e quanto ele ocupa.
 */
export function SnapCarousel<Item>({
  items,
  getKey,
  renderItem,
  labels,
  options,
  onApi,
  itemClassName,
  contentClassName,
  arrowTone = "page",
  hasMobileArrows = false,
  dotsClassName,
}: SnapCarouselProps<Item>) {
  const [api, setApi] = useState<CarouselApi>();
  const selectedIndex = useCarouselSelectedIndex(api);
  const [wheelGesturesPlugin] = useState(() => WheelGesturesPlugin());
  const handleApi = useEffectEvent((readyApi: NonNullable<CarouselApi>) => onApi?.(readyApi));

  useEffect(() => {
    if (api) handleApi(api);
  }, [api]);

  const arrowClassName = cn(
    ARROW_CLASSNAME,
    ARROW_TONE_CLASSNAME[arrowTone],
    hasMobileArrows ? "flex" : "hidden sm:flex",
  );

  return (
    <>
      <Carousel
        setApi={setApi}
        opts={options ?? getSnapLoopOptions(items.length)}
        plugins={[wheelGesturesPlugin]}
        className="w-full"
      >
        <CarouselContent className={cn("cursor-grab active:cursor-grabbing", contentClassName)}>
          {items.map((item, index) => (
            <CarouselItem key={getKey(item)} className={itemClassName}>
              {renderItem(item, index)}
            </CarouselItem>
          ))}
        </CarouselContent>

        {items.length > 1 ? (
          <>
            <CarouselPrevious
              variant="overlay"
              label={labels.previous}
              className={cn(arrowClassName, "left-2 sm:left-4")}
            />
            <CarouselNext
              variant="overlay"
              label={labels.next}
              className={cn(arrowClassName, "right-2 sm:right-4")}
            />
          </>
        ) : null}
      </Carousel>

      {/* As bolinhas moram fora do `<Carousel>` de propósito: as setas se
          centram na altura do elemento do carrossel (`inset-y-0 my-auto`), e
          com elas dentro o eixo desceria meia fileira de bolinhas. */}
      {labels.dot ? (
        <CarouselDots
          count={items.length}
          activeIndex={selectedIndex}
          onSelect={(index) => api?.scrollTo(index)}
          getLabel={labels.dot}
          className={dotsClassName}
        />
      ) : null}
    </>
  );
}
