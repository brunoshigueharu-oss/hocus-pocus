"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image from "next/image";

import { CarouselDots } from "@/components/carousel-dots";
import { GalleryLightbox } from "@/components/gallery/gallery-lightbox";
import type { Book } from "@/lib/data/schemas";
import { prefersReducedMotion } from "@/lib/motion";

/** Deslocamento (px) a partir do qual soltar o mouse conta como arrasto, e
 * não como clique na miniatura. */
const DRAG_CLICK_THRESHOLD_PX = 5;
/** `PointerEvent.button` do botão principal do mouse. */
const PRIMARY_BUTTON = 0;
/** Bit do botão principal em `PointerEvent.buttons` (os que estão apertados). */
const PRIMARY_BUTTON_MASK = 1;

type BookGalleryProps = {
  images: NonNullable<Book["gallery"]>;
  bookTitle: string;
};

/**
 * Faixa horizontal com miniaturas de outras fotos do livro (miolo, verso,
 * detalhes), abaixo da capa em vídeo — rola por toque/trackpad em qualquer
 * tela, e também por arrasto do mouse no desktop, com bolinhas de progresso
 * clicáveis embaixo. Clicar numa foto abre em tela cheia, com navegação entre
 * elas.
 *
 * É rolagem nativa (`overflow-x-auto` + scroll-snap), não o embla dos demais
 * carrosséis, de propósito: para uma tira de miniaturas ela já dá de graça o
 * trackpad, a inércia do toque, a semântica de lista e bolinhas corretas no
 * HTML do servidor. Só o arrasto com mouse é feito à mão.
 */
export function BookGallery({ images, bookTitle }: BookGalleryProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragOrigin = useRef({ x: 0, scrollLeft: 0 });
  const dragDistance = useRef(0);
  const isDragging = useRef(false);
  /** Encerra o arrasto em curso (tira os ouvintes da janela), se houver um. */
  const endDrag = useRef<(() => void) | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const updateActiveIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const cards = Array.from(track.children) as HTMLElement[];
    if (cards.length === 0) return;

    // No fim do scroll, o último card nunca "alcança" seu offsetLeft (o
    // container não rola além do próprio limite) — sem isso a última
    // bolinha nunca acende.
    const maxScrollLeft = track.scrollWidth - track.clientWidth;
    if (maxScrollLeft <= 0) {
      setActiveIndex(0);
      return;
    }
    if (track.scrollLeft >= maxScrollLeft - 1) {
      setActiveIndex(cards.length - 1);
      return;
    }

    const closest = cards.reduce(
      (closestIndex, card, index) =>
        Math.abs(card.offsetLeft - cards[0].offsetLeft - track.scrollLeft) <
        Math.abs(cards[closestIndex].offsetLeft - cards[0].offsetLeft - track.scrollLeft)
          ? index
          : closestIndex,
      0,
    );
    setActiveIndex(closest);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    track.addEventListener("scroll", updateActiveIndex, { passive: true });
    return () => track.removeEventListener("scroll", updateActiveIndex);
  }, [updateActiveIndex]);

  // Sair da página no meio de um arrasto não deixa ouvintes na janela.
  useEffect(() => () => endDrag.current?.(), []);

  // Arrasto só para mouse — toque já ganha scroll nativo com inércia, e
  // simular o drag também para touch tiraria essa inércia. Importante: NÃO
  // usar `setPointerCapture` aqui — capturar o ponteiro no <ul> redireciona
  // o pointerup (e o "click" nativo sintetizado a partir dele) para o
  // próprio <ul> em vez do <button> da miniatura sob o cursor, então o
  // onClick de abrir a foto nunca dispara. Ouvir pointermove/pointerup no
  // `window` dá o mesmo alcance (arrasto continua mesmo se o cursor sair do
  // track) sem desviar o clique.
  function handlePointerDown(event: ReactPointerEvent<HTMLUListElement>) {
    // Todo gesto começa do zero, também o de toque: a distância de um arrasto
    // de mouse que terminou fora da tira não pode engolir o próximo toque.
    dragDistance.current = 0;
    // Só o botão principal arrasta: o clique direito abre o menu do navegador,
    // que fica com o `pointerup`, e o arrasto nunca terminaria.
    if (event.pointerType !== "mouse" || event.button !== PRIMARY_BUTTON) return;
    const track = trackRef.current;
    if (!track) return;

    // Um arrasto que ficou sem `pointerup` não deixa ouvintes em dobro.
    // Antes de marcar o novo: encerrar o antigo desmarca `isDragging`.
    endDrag.current?.();
    isDragging.current = true;
    dragOrigin.current = { x: event.clientX, scrollLeft: track.scrollLeft };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    endDrag.current = handleWindowPointerUp;
  }

  function handleWindowPointerMove(event: globalThis.PointerEvent) {
    const track = trackRef.current;
    if (!track || !isDragging.current) return;
    // Botão já solto sem o `pointerup` ter chegado aqui (soltou fora da
    // janela, gesto cancelado): o arrasto acabou.
    if ((event.buttons & PRIMARY_BUTTON_MASK) === 0) {
      handleWindowPointerUp();
      return;
    }

    const delta = event.clientX - dragOrigin.current.x;
    dragDistance.current = Math.abs(delta);
    track.scrollLeft = dragOrigin.current.scrollLeft - delta;
  }

  function handleWindowPointerUp() {
    isDragging.current = false;
    endDrag.current = null;
    window.removeEventListener("pointermove", handleWindowPointerMove);
    window.removeEventListener("pointerup", handleWindowPointerUp);
  }

  function handleClickCapture(event: React.MouseEvent) {
    // Arrasto de verdade não deve abrir o lightbox da foto. `detail` zero é
    // ativação por teclado (Enter/Espaço), que nunca é o fim de um arrasto.
    if (event.detail > 0 && dragDistance.current > DRAG_CLICK_THRESHOLD_PX) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function scrollToIndex(index: number) {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - (track.firstElementChild as HTMLElement).offsetLeft, behavior: prefersReducedMotion() ? "instant" : "smooth" });
  }

  return (
    <div className="mt-4">
      {/* `overscroll-x-contain`: ao chegar na última foto, o arrasto para
          na tira em vez de escapar para o gesto de "voltar" do navegador. */}
      <ul
        ref={trackRef}
        role="list"
        aria-label={`Outras fotos de ${bookTitle}`}
        onPointerDown={handlePointerDown}
        onClickCapture={handleClickCapture}
        className="flex cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth pb-1 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, index) => (
          <li key={image.src} className="w-[88px] shrink-0 snap-start">
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={`Ver foto maior: ${image.alt}`}
              className="block aspect-[3/4] w-full select-none overflow-hidden rounded-md border border-border transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Image
                src={image.src}
                alt=""
                width={176}
                height={235}
                draggable={false}
                className="size-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <CarouselDots
        count={images.length}
        activeIndex={activeIndex}
        onSelect={scrollToIndex}
        getLabel={(index) => `Ir para foto ${index + 1}`}
        className="mt-1"
      />

      {openIndex !== null ? (
        <GalleryLightbox
          images={images}
          initialIndex={openIndex}
          getThumbnail={(index) => trackRef.current?.children[index]?.querySelector("button") ?? null}
          revealThumbnail={(index) => {
            trackRef.current?.children[index]?.scrollIntoView({ behavior: "instant", block: "nearest", inline: "nearest" });
          }}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </div>
  );
}
