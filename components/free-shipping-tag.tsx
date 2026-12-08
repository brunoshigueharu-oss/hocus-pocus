import { Truck } from "lucide-react";

import { cn } from "@/lib/utils";

/** Selo de frete grátis junto do preço, igual em combo, livro e edição de
 * campanha. */
export function FreeShippingTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-primary uppercase",
        className,
      )}
    >
      <Truck aria-hidden="true" className="size-4" />
      Frete grátis
    </span>
  );
}
