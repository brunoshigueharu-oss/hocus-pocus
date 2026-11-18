"use client";

import Image from "next/image";
import { useRef } from "react";

import { usePointerTilt } from "@/lib/use-pointer-tilt";

type UniverseShowcaseImageProps = {
  src: string;
  alt: string;
};

const MAX_TILT_DEGREES = 6;

/**
 * Ilustração do universo com leve tilt 3D que reage à posição do cursor em
 * qualquer ponto da tela — não precisa o mouse estar em cima da imagem, ela
 * "percebe" o cursor à distância e vira sutilmente na direção dele. Zoom
 * extra continua reservado pro hover direto (`group-hover`, puro CSS), como
 * uma resposta a mais quando o cursor chega perto. Sem sombra própria — só o
 * tilt e o zoom.
 *
 * O ângulo vem de `usePointerTilt`, medido a partir do centro da própria
 * imagem.
 */
export function UniverseShowcaseImage({ src, alt }: UniverseShowcaseImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);

  usePointerTilt(frameRef, { maxDegrees: MAX_TILT_DEGREES, origin: "element" });

  return (
    <div className="w-full max-w-md shrink-0 lg:w-[420px] [perspective:1200px]">
      <div
        ref={frameRef}
        className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl transition-transform duration-300 ease-out [transform:rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))]"
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 1024px) 420px, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      </div>
    </div>
  );
}
