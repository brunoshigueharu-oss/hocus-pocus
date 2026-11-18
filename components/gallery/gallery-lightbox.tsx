"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

import { animateUnlessReducedMotion } from "@/lib/motion";

import { LightboxDialog } from "./lightbox-dialog";

const CONTROL_LABELS = {
  close: "Fechar galeria",
  previous: "Imagem anterior",
  next: "Próxima imagem",
};

/** Proporção assumida enquanto a imagem ainda não informou a dela. */
const FALLBACK_ASPECT_RATIO = 3 / 4;
/** Margem em volta da foto: espaço das setas nas laterais (mais estreito no
 * mobile) e do botão de fechar + legenda na vertical. */
const HORIZONTAL_MARGIN_PX = { mobile: 112, desktop: 160 };
const VERTICAL_MARGIN_PX = 144;
const DESKTOP_MIN_WIDTH_PX = 640;

const OPEN_ANIMATION = { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" };
const CLOSE_ANIMATION = { duration: 230, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" } as const;

type Props = {
  images: { src: string; alt: string }[];
  initialIndex: number;
  getThumbnail: (index: number) => HTMLButtonElement | null;
  revealThumbnail: (index: number) => void;
  onClose: () => void;
};

type Bounds = { left: string; top: string; width: string; height: string };

/** Maior caixa na proporção da imagem que cabe na janela, centralizada. */
function fitFrame(frame: HTMLDivElement, image: HTMLImageElement | null | undefined) {
  const ratio =
    image?.naturalWidth && image.naturalHeight
      ? image.naturalWidth / image.naturalHeight
      : FALLBACK_ASPECT_RATIO;
  const horizontalMargin =
    window.innerWidth >= DESKTOP_MIN_WIDTH_PX ? HORIZONTAL_MARGIN_PX.desktop : HORIZONTAL_MARGIN_PX.mobile;
  const maxWidth = Math.max(1, window.innerWidth - horizontalMargin);
  const maxHeight = Math.max(1, window.innerHeight - VERTICAL_MARGIN_PX);
  const width = Math.min(maxWidth, maxHeight * ratio);
  const height = width / ratio;
  Object.assign(frame.style, {
    width: `${width}px`,
    height: `${height}px`,
    left: `${(window.innerWidth - width) / 2}px`,
    top: `${(window.innerHeight - height) / 2}px`,
  });
}

function frameBounds(frame: HTMLDivElement): Bounds {
  const { left, top, width, height } = frame.style;
  return { left, top, width, height };
}

function thumbnailBounds(thumbnail: HTMLButtonElement): Bounds {
  const box = (thumbnail.querySelector("img") ?? thumbnail).getBoundingClientRect();
  return { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` };
}

/**
 * Galeria de fotos em tela cheia: a foto cresce a partir da miniatura
 * clicada e, ao fechar, volta para a miniatura da foto em que parou.
 */
export function GalleryLightbox({ images, initialIndex, getThumbnail, revealThumbnail, onClose }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isClosing = useRef(false);
  const animation = useRef<Animation | null>(null);
  const initialThumbnail = useRef(getThumbnail(initialIndex));

  useLayoutEffect(() => {
    const layout = () => {
      if (frameRef.current) fitFrame(frameRef.current, getThumbnail(index)?.querySelector("img"));
    };
    layout();
    window.addEventListener("resize", layout);
    return () => window.removeEventListener("resize", layout);
  }, [index, getThumbnail]);

  // Abertura: roda depois do efeito acima (a moldura já está no tamanho final)
  // e depois do `showModal` do `LightboxDialog`, que é filho.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const thumbnail = initialThumbnail.current;
    if (frame && thumbnail) {
      animation.current = animateUnlessReducedMotion(
        frame,
        [thumbnailBounds(thumbnail), frameBounds(frame)],
        OPEN_ANIMATION,
      );
    }
    return () => animation.current?.cancel();
  }, []);

  async function close() {
    if (isClosing.current) return;
    isClosing.current = true;
    animation.current?.cancel();
    revealThumbnail(index);
    // O salto do carrossel é síncrono; espera um quadro pela geometria final.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (!dialogRef.current?.isConnected) return;

    const thumbnail = getThumbnail(index);
    if (thumbnail && frameRef.current) {
      animation.current = animateUnlessReducedMotion(
        frameRef.current,
        [frameBounds(frameRef.current), thumbnailBounds(thumbnail)],
        CLOSE_ANIMATION,
      );
      await animation.current?.finished.catch(() => {});
    }
    if (!dialogRef.current?.isConnected) return;

    // Fecha o modal antes de focar: com ele aberto, o resto da página é inerte.
    dialogRef.current.close();
    thumbnail?.focus({ preventScroll: true });
    onClose();
  }

  function navigate(delta: number) {
    if (isClosing.current) return;
    animation.current?.cancel();
    setIndex((current) => (current + delta + images.length) % images.length);
  }

  return (
    <LightboxDialog
      dialogRef={dialogRef}
      label="Galeria de imagens"
      controlLabels={CONTROL_LABELS}
      onRequestClose={() => void close()}
      onNavigate={images.length > 1 ? navigate : undefined}
    >
      <div ref={frameRef} className="absolute overflow-hidden">
        <Image
          src={images[index].src}
          alt={images[index].alt}
          fill
          sizes="90vw"
          onLoad={(event) => {
            if (frameRef.current && !isClosing.current) fitFrame(frameRef.current, event.currentTarget);
          }}
          className="object-cover"
        />
      </div>
      <p aria-live="polite" aria-atomic="true" className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-sm">
        {index + 1} / {images.length} · {images[index].alt}
      </p>
    </LightboxDialog>
  );
}
