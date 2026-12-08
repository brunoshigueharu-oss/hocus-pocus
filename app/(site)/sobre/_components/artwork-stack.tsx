"use client";

import Image from "next/image";
import { useState } from "react";

import type { Artwork } from "@/lib/data/about";
import { cn } from "@/lib/utils";

/** Posição de cada folha, da frente para trás: todas retas, só a borda de baixo aparece. */
const SLOT_CLASSNAMES = [
  "z-40",
  "z-30 translate-y-[2.4%] scale-x-96",
  "z-20 translate-y-[4.8%] scale-x-92",
  "z-10 translate-y-[4.8%] scale-x-92",
];
const HIDDEN_SLOT_CLASSNAME = "z-0";

type ArtworkStackProps = {
  artworks: Artwork[];
};

/** Pilha de ilustrações: clicar passa a folha da frente para o fundo da pilha. */
export function ArtworkStack({ artworks }: ArtworkStackProps) {
  const [frontIndex, setFrontIndex] = useState(0);
  const [leaving, setLeaving] = useState<readonly number[]>([]);
  const [hasInteracted, setHasInteracted] = useState(false);

  const handleNext = () => {
    setLeaving((current) =>
      current.includes(frontIndex) ? current : [...current, frontIndex],
    );
    setFrontIndex((frontIndex + 1) % artworks.length);
    setHasInteracted(true);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Ver próxima ilustração"
        onClick={handleNext}
        className="relative block aspect-[1600/1172] w-full cursor-pointer touch-manipulation rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="absolute inset-0">
          {artworks.map((artwork, index) => {
            const slot = (index - frontIndex + artworks.length) % artworks.length;
            return (
              <span
                key={artwork.src}
                onAnimationEnd={() =>
                  setLeaving((current) => current.filter((item) => item !== index))
                }
                className={cn(
                  "absolute inset-x-0 top-0 aspect-[1600/1113] overflow-hidden rounded-xl border border-border bg-background shadow-sm transition-[translate,scale] duration-500",
                  SLOT_CLASSNAMES[slot] ?? HIDDEN_SLOT_CLASSNAME,
                  leaving.includes(index) && "animate-sheet-to-back",
                )}
              >
                <Image
                  src={artwork.src}
                  alt={artwork.alt}
                  fill
                  sizes="(min-width: 1024px) 456px, 100vw"
                  preload={index === 0}
                  loading={index === 0 ? undefined : "eager"}
                  className="object-cover"
                />
              </span>
            );
          })}
        </span>
      </button>
      <p aria-live="polite" className="sr-only">
        {hasInteracted ? artworks[frontIndex].alt : ""}
      </p>
    </>
  );
}
