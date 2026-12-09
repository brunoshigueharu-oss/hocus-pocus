"use client";

import { useRef, type ReactNode } from "react";
import Image from "next/image";

import { LazyVideo } from "@/components/lazy-video";
import { usePointerTilt } from "@/lib/use-pointer-tilt";
import { cn } from "@/lib/utils";

import { SHEET_AREA_CLASS } from "./paper-sheet-area";

const MAX_TILT_DEG = 10;

const TILT_CLASS =
  "transition-transform duration-[120ms] ease-out [transform:rotate(var(--sheet-rotate))_perspective(900px)_rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))]";

/**
 * Duas folhas "jogadas" sobre a mesa, ambas inclinando levemente seguindo o
 * mouse. Um `usePointerTilt` só, no contêiner: as variáveis `--tilt-x`/
 * `--tilt-y` são herdadas pelas duas folhas, que somam a elas a própria
 * rotação de repouso.
 *
 * Folha da frente: vídeo (`paper-sketch.mp4`, um take real de mão
 * desenhando em papel branco) sobreposto ao `paper.png` com
 * `mix-blend-mode: multiply` — o fundo claro do vídeo multiplica pra
 * "sumir" contra o papel, sobrando só o traço escuro do desenho, como se
 * tivesse sido desenhado direto na folha.
 *
 * Folha de trás: a arte estática (`paper-sketch-art.png`) sobreposta ao
 * `paper.png`. Sem blend mode — o PNG já tem canal alpha real (traços
 * escuros semi-transparentes sobre fundo transparente), então a
 * composição normal já basta.
 *
 * Sem canvas de rastro e sem lápis desenhado à mão — ver
 * docs/superpowers/specs/2026-08-12-upsell-paper-pencil-effect-design.md
 * (Revisão 3) para o porquê de terem sido removidos, Revisão 4 pro tilt
 * global, e Revisão 5 pro vídeo/arte.
 */
export function PaperTiltEffect() {
  const tableRef = useRef<HTMLDivElement>(null);
  usePointerTilt(tableRef, { maxDegrees: MAX_TILT_DEG });

  return (
    <div
      ref={tableRef}
      aria-hidden="true"
      className="relative h-[380px] w-full max-w-[460px] select-none sm:h-[430px]"
    >
      {/* Folha de trás */}
      <Sheet className="right-0 top-2 [--sheet-rotate:9deg]" shadowClassName="drop-shadow-md">
        <div className={SHEET_AREA_CLASS}>
          <Image
            src="/images/upsell/paper-sketch-art.png"
            alt=""
            fill
            sizes="260px"
            className="pointer-events-none object-contain"
          />
        </div>
      </Sheet>

      {/* Folha da frente, em primeiro plano */}
      <Sheet className="bottom-0 left-0 [--sheet-rotate:-6deg]" shadowClassName="drop-shadow-xl">
        {/* clip-path corta a coluna preta de 1px nas bordas laterais do vídeo.
            `LazyVideo`: o card fica no meio da página, então o arquivo só
            baixa perto da tela e o vídeo para quando sai dela. */}
        <LazyVideo
          src="/videos/upsell/paper-sketch.mp4"
          autoPlay
          loop
          muted
          playsInline
          className={`${SHEET_AREA_CLASS} pointer-events-none object-cover mix-blend-multiply [clip-path:inset(0_1px)]`}
        />
      </Sheet>
    </div>
  );
}

/** Uma folha de papel (`paper.png`) com o desenho (`children`) por cima.
 * `className` posiciona a folha na mesa e define a rotação de repouso
 * (`--sheet-rotate`). */
function Sheet({
  className,
  shadowClassName,
  children,
}: {
  className: string;
  shadowClassName: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("absolute h-[300px] w-[230px] sm:h-[340px] sm:w-[260px]", className)}>
      <div className={cn("absolute inset-0", TILT_CLASS)}>
        <div className="relative mx-auto aspect-[656/900] h-full">
          <Image
            src="/images/upsell/paper.png"
            alt=""
            fill
            sizes="260px"
            className={cn("object-contain", shadowClassName)}
          />
          {children}
        </div>
      </div>
    </div>
  );
}
