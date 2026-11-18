"use client";

import { useRef } from "react";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

/**
 * Preço "de" que se risca sozinho: o traço cresce da esquerda pra direita
 * quando o banner entra em cena, e refaz o gesto toda vez que o slide volta
 * (o `overflow-hidden` do carousel tira os slides parados de vista, então o
 * observer já devolve `false` pra eles).
 *
 * O `<s>` perde o `line-through` nativo (`no-underline`) porque
 * `text-decoration` não anima — quem risca é o `<span>` posicionado. Esse
 * traço nasce sem `transform`, ou seja, já riscado: sem JS, ou com
 * reduced-motion, o preço antigo continua cortado. A animação mostra o
 * gesto, nunca é ela que informa o desconto.
 */
export function ComboOriginalPrice({ amount }: { amount: string }) {
  const priceRef = useRef<HTMLElement>(null);
  const { isInView } = useInView(priceRef, { threshold: 1 });

  return (
    <s
      ref={priceRef}
      className="relative w-fit font-display text-sm text-muted-foreground no-underline tabular-nums"
    >
      <span className="sr-only">De </span>
      {amount}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-0 top-1/2 h-px origin-left bg-muted-foreground",
          isInView && "animate-combo-strike",
        )}
      />
    </s>
  );
}
