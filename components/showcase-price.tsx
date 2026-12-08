import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Price } from "./price";

type ShowcasePriceProps = {
  /** Preço cobrado, em centavos. */
  amount: number;
  /** Preço "de", em centavos, riscado em cima do preço. */
  originalAmount?: number;
  /** Os selos ao lado do preço: status, edição, frete grátis. */
  children: ReactNode;
  className?: string;
};

/**
 * Preço grande das aberturas de livro e de campanha, com os selos ao lado.
 *
 * Com o "de" riscado em cima, o preço ocupa duas linhas: `items-end` assenta os
 * selos no pé dele, e o `pb-1` os sobe até a altura dos algarismos, como o
 * frete grátis no banner de combo. Sem promoção, o resultado é o mesmo de
 * antes: selos centralizados no preço.
 */
export function ShowcasePrice({ amount, originalAmount, children, className }: ShowcasePriceProps) {
  return (
    <div className={cn("flex flex-wrap items-end gap-x-4 gap-y-2", className)}>
      <Price
        layout="stacked"
        amount={amount}
        originalAmount={originalAmount}
        className="text-2xl font-bold"
      />
      <div className="flex flex-wrap items-center gap-4 pb-1">{children}</div>
    </div>
  );
}
