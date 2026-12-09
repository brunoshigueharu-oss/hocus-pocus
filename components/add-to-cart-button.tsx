"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";
import type { CartItemType } from "@/lib/cart/cart-line";
import { cn } from "@/lib/utils";

/** Por quanto tempo o botão mostra `addedLabel` depois do clique. */
const ADDED_LABEL_MS = 2000;

type AddToCartButtonProps = {
  type: CartItemType;
  slug: string;
  label: string;
  addedLabel: string;
  /** `brand` (amarelo da marca, texto preto) é o padrão de todo CTA de
   *  compra do site; `default` (marrom) serve para fundos em que o amarelo
   *  some. */
  variant?: "default" | "brand";
  /** CTA que ocupa a largura da coluna (oferta de campanha, banner de combo):
   *  a pílula cresce. `w-full` em `className` não serve — o botão vive num
   *  invólucro do tamanho do conteúdo, e 100% dele é o próprio botão. */
  isFullWidth?: boolean;
  className?: string;
  secondaryAction?: ReactNode;
};

export function AddToCartButton({
  type,
  slug,
  label,
  addedLabel,
  variant = "brand",
  isFullWidth = false,
  className,
  secondaryAction,
}: AddToCartButtonProps) {
  const { addItem, resolvedLines } = useCart();
  const [hasJustAdded, setHasJustAdded] = useState(false);

  const [hasAdded, setHasAdded] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const line = resolvedLines.find((item) => item.type === type && item.slug === slug);

  useEffect(() => {
    return () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, []);

  function handleClick() {
    // Nunca confirmar o que não entrou no carrinho.
    const isSaved = addItem(type, slug, 1);
    setHasSaveFailed(!isSaved);
    setHasJustAdded(isSaved);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    if (!isSaved) return;
    setHasAdded(true);
    resetTimer.current = setTimeout(() => setHasJustAdded(false), ADDED_LABEL_MS);
  }

  return (
    <div
      className={cn(
        "min-w-0 max-w-full flex-col items-start",
        isFullWidth ? "flex w-full" : "inline-flex",
      )}
    >
      <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", isFullWidth && "w-full")}>
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            buttonVariants({ variant, size: "pill" }),
            "gap-2",
            isFullWidth && "h-12 w-full text-base",
            className,
          )}
        >
          <span className="grid">
            <span className={cn("col-start-1 row-start-1", hasJustAdded && "invisible")} aria-hidden={hasJustAdded}>
              {label}
            </span>
            <span className={cn("col-start-1 row-start-1 inline-flex items-center justify-center gap-2", !hasJustAdded && "invisible")} aria-hidden={!hasJustAdded}>
              <Check className="size-4" aria-hidden="true" />
              {addedLabel}
            </span>
          </span>
        </button>
        {secondaryAction}
      </div>
      <p role="status" aria-atomic="true" className="text-sm leading-relaxed text-foreground/80">
        {hasSaveFailed ? (
          <span className="mt-2 block text-destructive">
            Seu navegador não deixou guardar o carrinho. Libere os dados do site e tente de novo.
          </span>
        ) : hasAdded && line ? (
          <span className="mt-2 block">
            <span className="font-medium">{line.title}</span> adicionado ao carrinho.
            <span className="sr-only"> Quantidade no carrinho: {line.quantity}.</span>
          </span>
        ) : null}
      </p>
      {hasAdded && line ? (
        <Link href="/carrinho" className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          Ver carrinho
        </Link>
      ) : null}
    </div>
  );
}
