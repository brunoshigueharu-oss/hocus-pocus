import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Disco translúcido dos controles sobre mídia (pausar, virar a capa, tela
 * cheia, dia/noite). Discreto em repouso e opaco no hover/foco; quem o usa
 * acrescenta o `group-hover/<nome>:opacity-80` do quadro que o contém.
 */
export function MediaControlButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "flex size-8 items-center justify-center rounded-full border border-white/25 bg-black/20 text-white opacity-50 backdrop-blur-[2px] transition-all duration-200 hover:bg-black/30 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
        className,
      )}
      {...props}
    />
  );
}
