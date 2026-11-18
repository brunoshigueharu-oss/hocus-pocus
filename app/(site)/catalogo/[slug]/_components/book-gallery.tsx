"use client";

import { useRef, useState } from "react";
import Image from "next/image";

import { CarouselDots } from "@/components/carousel-dots";
import { GalleryLightbox } from "@/components/gallery/gallery-lightbox";
import { useCarouselSelectedIndex, useCarouselSnapCount } from "@/components/snap-carousel";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import type { Book } from "@/lib/data/schemas";
import { REDUCED_MOTION_QUERY } from "@/lib/motion";

type BookGalleryProps = {
  images: NonNullable<Book["gallery"]>;
  bookTitle: string;
};

/**
 * Faixa horizontal com miniaturas de outras fotos do livro (miolo, verso,
 * detalhes), abaixo da capa em vídeo — o mesmo carrossel embla do resto do
 * site: arrasta com mouse ou toque (e um arrasto não conta como clique), com
 * bolinhas de progresso clicáveis embaixo. Clicar numa foto abre em tela
 * cheia, com navegação entre elas.
 *
 * `dragFree` porque as miniaturas são pequenas e muitas cabem de uma vez: a
 * tira para onde o gesto parou, sem puxar para um encaixe. `containScroll`
 * impede a tira de rolar além da última foto, e é por isso que as bolinhas
 * contam posições de parada (`useCarouselSnapCount`), não fotos — quando
 * todas cabem na largura, não há o que rolar e as bolinhas somem.
 */
export function BookGallery({ images, bookTitle }: BookGalleryProps) {
  const [api, setApi] = useState<CarouselApi>();
  const activeIndex = useCarouselSelectedIndex(api);
  const snapCount = useCarouselSnapCount(api);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mt-4">
      <Carousel
        setApi={setApi}
        aria-label={`Outras fotos de ${bookTitle}`}
        opts={{
          align: "start",
          dragFree: true,
          containScroll: "trimSnaps",
          breakpoints: { [REDUCED_MOTION_QUERY]: { duration: 0 } },
        }}
      >
        <CarouselContent className="-ml-2 cursor-grab pb-1 active:cursor-grabbing">
          {images.map((image, index) => (
            <CarouselItem key={image.src} className="w-24 shrink-0 basis-auto pl-2">
              <button
                ref={(node) => {
                  thumbnails.current[index] = node;
                }}
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`Ver foto maior: ${image.alt}`}
                className="block aspect-[3/4] w-full select-none overflow-hidden rounded-md border border-border transition hover:opacity-80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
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
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <CarouselDots
        count={snapCount}
        activeIndex={activeIndex}
        onSelect={(index) => api?.scrollTo(index)}
        getLabel={(index) => `Ir para foto ${index + 1}`}
        className="mt-1"
      />

      {openIndex !== null ? (
        <GalleryLightbox
          images={images}
          initialIndex={openIndex}
          getThumbnail={(index) => thumbnails.current[index]}
          // Sem animar: o lightbox mede a miniatura logo em seguida. O índice
          // é de parada, não de foto — o embla limita à última, onde as fotos
          // finais já estão à vista.
          revealThumbnail={(index) => api?.scrollTo(index, true)}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </div>
  );
}
