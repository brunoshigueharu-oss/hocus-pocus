"use client";

import { useCallback, useEffect, useRef } from "react";
import Image from "next/image";

import { usePointerTilt, type Pointer } from "@/lib/use-pointer-tilt";
import { cn } from "@/lib/utils";

const MAX_TILT_DEG = 8;

const TILT_CLASS =
  "transition-transform duration-[120ms] ease-out [transform:perspective(900px)_rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))]";

type TiltingPaperProps = {
  className?: string;
  /** Opcional: prancha do miolo exibida sozinha, sem folha de papel por
   * trás. Deve vir já em paisagem (1400×989) — a caixa usa essa proporção.
   * Sem blend mode nem filtro: a prancha serve para comparar cor entre
   * edições, e qualquer efeito alteraria a cor da arte. Sem ela, a caixa
   * fica com um fundo neutro no lugar. */
  page?: { src: string; alt: string };
};

/**
 * Prancha do miolo (a ilustração sozinha, sem mockup de papel) que inclina
 * levemente seguindo o mouse (`usePointerTilt`, medido pela janela: as duas
 * pranchas da comparação inclinam juntas). Uma sombra leve embaixo dá o ar
 * de folha solta sobre a página.
 *
 * Junto com o tilt, uma luz difusa segue o cursor. É uma luz só para todas
 * as pranchas da tela: o centro do gradiente fica na posição do cursor
 * relativa a cada prancha, com raio fixo em px (não relativo ao tamanho
 * dela), então duas pranchas na mesma tela mostram pedaços do mesmo feixe em
 * vez de cada uma ter o seu. Posição via CSS vars (`--glare-x`/`--glare-y`) no
 * próprio elemento, sem re-render; aparece no primeiro movimento e some
 * quando o mouse sai da janela.
 */
export function TiltingPaper({ className, page }: TiltingPaperProps) {
  const paperRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  // Último cursor visto: rolar a página com a roda não dispara `mousemove`,
  // mas move a folha sob o cursor — sem reposicionar no `scroll`, a luz
  // "grudaria" na folha e pularia no próximo movimento do mouse.
  const lastPointer = useRef<Pointer | null>(null);

  const positionGlare = useCallback((pointer: Pointer | null) => {
    const glare = glareRef.current;
    if (!glare) return;
    lastPointer.current = pointer;
    glare.classList.toggle("opacity-0", pointer === null);
    if (!pointer) return;
    const glareBox = glare.getBoundingClientRect();
    glare.style.setProperty("--glare-x", `${Math.round(pointer.x - glareBox.left)}px`);
    glare.style.setProperty("--glare-y", `${Math.round(pointer.y - glareBox.top)}px`);
  }, []);

  usePointerTilt(paperRef, { maxDegrees: MAX_TILT_DEG, onPointer: positionGlare });

  useEffect(() => {
    let frameId = 0;
    // No máximo uma medição por quadro: `positionGlare` lê o layout, e o
    // `scroll` dispara várias vezes entre um quadro e outro.
    function handleScroll() {
      if (frameId !== 0 || !lastPointer.current) return;
      frameId = requestAnimationFrame(() => {
        frameId = 0;
        if (lastPointer.current) positionGlare(lastPointer.current);
      });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      if (frameId !== 0) cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [positionGlare]);

  return (
    <div ref={paperRef} className={cn(TILT_CLASS, className)}>
      <div className="relative aspect-[1400/989] overflow-hidden bg-muted shadow-[0_12px_28px_-10px_rgb(0_0_0/0.35)]">
        {page && (
          <Image
            src={page.src}
            alt={page.alt}
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 768px) 256px, (min-width: 640px) 224px, 288px"
            className="object-cover"
          />
        )}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-radial-[circle_600px_at_var(--glare-x)_var(--glare-y)] from-white/9 via-white/3 via-45% to-white/0 opacity-0 transition-opacity"
        />
      </div>
    </div>
  );
}
