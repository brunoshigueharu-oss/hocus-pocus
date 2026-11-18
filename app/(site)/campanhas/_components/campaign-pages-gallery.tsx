"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { GalleryLightbox } from "@/components/gallery/gallery-lightbox";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";

import {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { Campaign } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";
import { CarouselDots } from "@/components/carousel-dots";
import { getSnapLoopOptions, useCarouselSelectedIndex } from "@/components/snap-carousel";

type GalleryImages = NonNullable<Campaign["gallery"]>;

/** Mesmo disco translúcido das setas de carrossel do resto do site
 * (`box-contents-section.tsx`): sobre fundo claro é o `variant="overlay"` do
 * Button (`background/80`), não o `white/8` que o Hero usa sobre vídeo. */
const NAV_BUTTON_CLASSNAME =
  "flex size-11 disabled:opacity-40 sm:flex";

/**
 * Fileira horizontal com as páginas do miolo, em carrossel embla — a grade
 * anterior recortava cada página num quadro `4/3` com `object-cover` e as
 * ilustrações (que são retrato, ~1181×1600) chegavam decapitadas.
 *
 * Aqui cada página aparece inteira e no formato original: a moldura é um
 * retângulo `3/4` fixo — um fio mais larga que a mais larga das artes — e o
 * `object-contain` encaixa a arte dentro dela sem cortar nem distorcer, seja
 * qual for a proporção exata do arquivo. A sobra lateral (no máximo ~2% de
 * cada lado, porque as digitalizações variam de 1155 a 1192px de largura)
 * fica invisível porque a moldura não tem borda nem fundo — a página flutua
 * solta sobre o papel da seção.
 *
 * A sombra é `drop-shadow` (filtro), não `shadow` (box-shadow): o filtro
 * segue o alfa do que foi renderizado, então abraça a borda real da arte em
 * vez do retângulo da moldura — é o que faz a sobra do `object-contain`
 * desaparecer. No hover a página sobe alguns pixels e a sombra abre junto,
 * dando a impressão de que ela descolou do papel; sem zoom, para não
 * atropelar as vizinhas. A curva é a default do Tailwind (`ease-in-out`,
 * `cubic-bezier(.4,0,.2,1)`), não o `ease-out` que estava aqui antes: o
 * `ease-out` arranca na velocidade máxima, e num deslocamento de 16px isso
 * lê como tranco. Partindo e chegando devagar, a página parece estar sendo
 * levantada, não empurrada.
 *
 * O `py-12` do trilho é o que dá espaço para essa subida e para a sombra: o
 * viewport do embla é `overflow-hidden` e cortaria as duas. Sendo simétrico,
 * ele também mantém as setas centradas na altura das páginas.
 *
 * Carrossel infinito com encaixe: as opções e o porquê de cada uma estão em
 * `getSnapLoopOptions` (`components/snap-carousel.ts`), compartilhadas com a
 * prateleira da Home. Aqui o encaixe importa ainda mais — a página é grande e
 * a fileira é curta, e com `dragFree` um gesto de trackpad parava a fileira
 * entre duas páginas.
 */
export function CampaignPagesGallery({ images }: { images: GalleryImages }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  const [api, setApi] = useState<CarouselApi>();
  const activeIndex = useCarouselSelectedIndex(api);
  const [wheelGesturesPlugin] = useState(() => WheelGesturesPlugin());

  if (images.length === 0) return null;

  return (
    <>
      <Carousel
        setApi={setApi}
        opts={getSnapLoopOptions(images.length)}
        plugins={[wheelGesturesPlugin]}
        className="w-full"
      >
        <CarouselContent className="-ml-5 cursor-grab py-12 sm:-ml-6 active:cursor-grabbing">
          {images.map((image, index) => (
            <CarouselItem key={image.src} className="basis-auto pl-5 sm:pl-6">
              <button
                ref={(node) => { thumbnails.current[index] = node; }}
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={`Ver página maior: ${image.alt}`}
                className="group block h-[340px] w-[255px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:h-[440px] sm:w-[330px] lg:h-[520px] lg:w-[390px]"
              >
                {/* `alt=""`: o texto já está no `aria-label` do botão, e
                    repeti-lo aqui faria o leitor de tela dizer duas vezes.
                    `width`/`height` são só o tamanho de render pedido ao
                    otimizador — não a proporção do arquivo, que varia de
                    página para página e quem resolve é o `object-contain`. */}
                <Image
                  src={image.src}
                  alt=""
                  width={390}
                  height={520}
                  draggable={false}
                  sizes="(min-width: 1024px) 390px, (min-width: 640px) 330px, 255px"
                  className="size-full select-none object-contain drop-shadow-xl transition-[transform,filter] duration-300 ease-in-out motion-safe:group-hover:-translate-y-4 motion-safe:group-hover:drop-shadow-2xl motion-reduce:transition-none"
                />
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>

        {images.length > 1 ? (
          <>
            <CarouselPrevious variant="overlay" aria-label="Página anterior" className={cn(NAV_BUTTON_CLASSNAME, "left-2 sm:left-4")} />
            <CarouselNext variant="overlay" aria-label="Próxima página" className={cn(NAV_BUTTON_CLASSNAME, "right-2 sm:right-4")} />
          </>
        ) : null}
      </Carousel>

      <CarouselDots
        count={images.length}
        activeIndex={activeIndex}
        onSelect={(index) => api?.scrollTo(index)}
        getLabel={(index) => `Ir para página ${index + 1}`}
      />
      {openIndex !== null ? (
        <GalleryLightbox
          images={images}
          initialIndex={openIndex}
          getThumbnail={(index) => thumbnails.current[index]}
          revealThumbnail={(index) => {
            thumbnails.current[index]?.closest("[data-slot=carousel]")?.scrollIntoView({ behavior: "instant", block: "center", inline: "nearest" });
            api?.scrollTo(index, true);
          }}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </>
  );
}
