import { cn } from "@/lib/utils";

import { Seal } from "@/components/seal";

/**
 * Capa em CSS para o título que ainda não tem vídeo de capa enviado pela
 * editora: painel branco, moldura interna, selo e o título.
 */
export function BookCoverPlaceholder({ title, isLarge }: { title: string; isLarge: boolean }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={cn("absolute rounded border border-border", isLarge ? "inset-5" : "inset-3")}
      />
      <div
        aria-hidden="true"
        className={cn(
          "absolute flex items-center justify-center rounded-full bg-muted text-foreground/70",
          isLarge ? "right-5 top-5 size-12" : "right-3 top-3 size-9",
        )}
      >
        <Seal className={isLarge ? "size-7" : "size-5"} />
      </div>

      <span
        aria-hidden="true"
        className={cn(
          "absolute font-display leading-tight text-foreground",
          isLarge ? "inset-x-6 bottom-6 text-3xl" : "inset-x-4 bottom-4 text-lg",
        )}
      >
        {title}
      </span>
    </>
  );
}
