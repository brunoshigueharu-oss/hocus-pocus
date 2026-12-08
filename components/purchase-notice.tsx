import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type PurchaseNoticeProps = {
  children: ReactNode;
  /** Ocupa a largura da coluna, como o botão que ela substitui. */
  isFullWidth?: boolean;
  className?: string;
};

/**
 * A pílula que fica no lugar do botão de compra quando não dá para comprar:
 * "Tiragem esgotada", "Em breve". Contorno, e não botão apagado, para não
 * convidar ao clique.
 */
export function PurchaseNotice({ children, isFullWidth = false, className }: PurchaseNoticeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-11 items-center justify-center rounded-full border border-border px-7 text-sm font-medium text-muted-foreground",
        isFullWidth && "flex h-12 w-full text-base",
        className,
      )}
    >
      {children}
    </span>
  );
}
