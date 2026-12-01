"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import type { Artwork } from "@/lib/data/about";
import { cn } from "@/lib/utils";

import { loadPaperPhotos, playPaperStopMotion } from "./paper-stop-motion";

/** Posição de cada folha, da frente para trás: todas retas, só a borda de baixo aparece. */
const SLOT_CLASSNAMES = [
  "z-40",
  "z-30 translate-y-[2.4%] scale-x-96",
  "z-20 translate-y-[4.8%] scale-x-92",
  "z-10 translate-y-[4.8%] scale-x-92",
];
const HIDDEN_SLOT_CLASSNAME = "z-0";
const VISIBLE_THRESHOLD = 0.4;

type IntroPhase = "waiting" | "playing" | "done";

const PHASE_CLASSNAMES: Record<IntroPhase, string> = {
  waiting: "animate-paper-wait",
  playing: "opacity-0",
  done: "",
};

type ArtworkStackProps = {
  artworks: Artwork[];
};

/**
 * Pilha de ilustrações. A primeira chega em stop motion, como papel
 * amassado se abrindo, e clicar passa a folha da frente para o fundo da pilha.
 */
export function ArtworkStack({ artworks }: ArtworkStackProps) {
  const [phase, setPhase] = useState<IntroPhase>("waiting");
  const [frontIndex, setFrontIndex] = useState(0);
  const [leaving, setLeaving] = useState<readonly number[]>([]);
  const [hasInteracted, setHasInteracted] = useState(false);
  const sheetRef = useRef<HTMLSpanElement>(null);
  const stackRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    const stack = stackRef.current;
    const image = stack?.querySelector("img");
    if (!sheet || !stack || !image) return;
    // Se a espera do CSS já acabou (reduced-motion ou rede lenta), a arte está
    // à vista: não escondê-la de novo só para animar.
    const isWaiting = () =>
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      stack.getAnimations().some((animation) => animation.playState === "running");

    let isCancelled = false;
    let stopMotion: (() => void) | undefined;

    let photos: HTMLImageElement[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        stopMotion = playPaperStopMotion(sheet, photos, () => setPhase("done"));
      },
      { threshold: VISIBLE_THRESHOLD },
    );

    const loadIntro = async () => {
      await image.decode();
      return isWaiting() ? loadPaperPhotos() : [];
    };

    loadIntro()
      .then((loadedPhotos) => {
        if (isCancelled) return;
        photos = loadedPhotos;
        if (photos.length === 0 || !isWaiting()) {
          setPhase("done");
          return;
        }
        setPhase("playing");
        observer.observe(sheet);
      })
      .catch(() => {
        if (!isCancelled) setPhase("done");
      });

    return () => {
      isCancelled = true;
      observer.disconnect();
      stopMotion?.();
    };
  }, []);

  const handleNext = () => {
    if (phase === "playing") return;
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
        <span ref={stackRef} className={cn("absolute inset-0", PHASE_CLASSNAMES[phase])}>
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
                  phase === "playing"
                    ? slot === 0 && "z-40"
                    : (SLOT_CLASSNAMES[slot] ?? HIDDEN_SLOT_CLASSNAME),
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
        <span ref={sheetRef} className="pointer-events-none absolute inset-x-0 top-0 z-50 aspect-[1600/1113] rounded-xl" />
      </button>
      <p aria-live="polite" className="sr-only">
        {hasInteracted ? artworks[frontIndex].alt : ""}
      </p>
    </>
  );
}
