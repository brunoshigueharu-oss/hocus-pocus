"use client";

import { useRef, useState } from "react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";

import { LightboxDialog } from "@/components/gallery/lightbox-dialog";
import { LazyVideo } from "@/components/lazy-video";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type BoxItems = NonNullable<Book["boxContents"]>["items"];

const NAV_BUTTON_CLASSNAME = "hidden size-11 disabled:opacity-40 sm:flex";

const LIGHTBOX_CONTROL_LABELS = {
  close: "Fechar",
  previous: "Item anterior",
  next: "Próximo item",
};

/**
 * Faixa com os vídeos dos itens da caixa, em carrossel infinito (embla) —
 * todos os itens no mesmo tamanho, com o nome de cada um logo abaixo do
 * vídeo. No desktop mostra 2 itens inteiros mais uma fatia do próximo (pra
 * convidar ao scroll), centralizado dentro do `max-w-6xl` (não ocupa a
 * largura inteira da página); no mobile o item ocupa quase a faixa toda.
 * O plugin `embla-carousel-wheel-gestures` dá suporte a scroll do
 * mouse/trackpad (por padrão o embla só responde a arrasto e aos botões).
 * `dragFree: true` é necessário junto com o plugin — sem ele, cada gesto de
 * scroll é tratado como um arrasto "paginado" que, se não ultrapassar metade
 * da distância até o próximo item, anima de volta pro item atual (sensação
 * de "puxão" na direção contrária). Clicar em um item abre o vídeo em tela
 * cheia (`LightboxDialog`), com navegação entre eles.
 */
export function BoxContentsCarousel({
  items,
  lightboxLabel,
}: {
  items: BoxItems;
  /** Nome acessível do visualizador quando o item não tem `label`. */
  lightboxLabel: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [wheelGesturesPlugin] = useState(() => WheelGesturesPlugin());
  const hasMultipleItems = items.length > 1;
  const openItem = openIndex === null ? null : items[openIndex];

  function navigate(delta: number) {
    setOpenIndex((current) =>
      current === null ? current : (current + delta + items.length) % items.length,
    );
  }

  return (
    <>
      <Carousel
        opts={{ loop: hasMultipleItems, align: "start", dragFree: true }}
        plugins={[wheelGesturesPlugin]}
        className="w-full"
      >
        <CarouselContent className="cursor-grab sm:-ml-6 active:cursor-grabbing">
          {items.map((item, index) => (
            <CarouselItem
              key={item.videoSrc}
              className="basis-[78%] sm:basis-[55%] sm:pl-6 lg:basis-[42%]"
            >
                <button
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={item.label ? `Ver em tela cheia: ${item.label}` : "Ver em tela cheia"}
                className="group relative aspect-[1670/1970] w-full overflow-hidden rounded-2xl transition-shadow duration-300 ease-out hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {/* Carrossel monta todos os itens da caixa de uma vez. */}
                <LazyVideo
                  className="absolute inset-0 h-full w-full object-cover"
                  src={item.videoSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  draggable={false}
                />
              </button>
              {item.label ? (
                <p className="mt-3 text-center font-serif text-muted-foreground">
                  {item.label}
                </p>
              ) : null}
              </CarouselItem>
            ))}
        </CarouselContent>

        {hasMultipleItems ? (
          <>
            <CarouselPrevious variant="overlay" className={cn(NAV_BUTTON_CLASSNAME, "left-2 sm:left-4")} />
            <CarouselNext variant="overlay" className={cn(NAV_BUTTON_CLASSNAME, "right-2 sm:right-4")} />
          </>
        ) : null}
      </Carousel>

      {openItem ? (
        <LightboxDialog
          dialogRef={dialogRef}
          label={openItem.label ?? lightboxLabel}
          controlLabels={LIGHTBOX_CONTROL_LABELS}
          onRequestClose={() => setOpenIndex(null)}
          onNavigate={hasMultipleItems ? navigate : undefined}
        >
          {/* `pointer-events-none` na moldura: o clique em volta do vídeo
              chega ao fundo do diálogo, que fecha. */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <video
              key={openItem.videoSrc}
              className="pointer-events-auto h-[85vh] w-auto max-w-[90vw] object-contain"
              src={openItem.videoSrc}
              autoPlay
              loop
              muted
              playsInline
              controls
            />
          </div>
        </LightboxDialog>
      ) : null}
    </>
  );
}
