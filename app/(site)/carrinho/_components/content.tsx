"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { EmptyCartNotice } from "@/components/empty-cart-notice";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";
import { cartLineKey } from "@/lib/cart/cart-line";
import type { UnavailableReason } from "@/lib/data/book-availability";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import { QuantityInput } from "./quantity-input";
import { UndoNotice } from "./undo-notice";
import { useUndoableRemoval } from "./use-undoable-removal";

/** Por que a linha não pode seguir para o checkout, e o que fazer. */
const UNAVAILABLE_MESSAGE: Record<UnavailableReason, string> = {
  esgotado: "Esgotado. Remova para continuar.",
  "sem-produto-wix": "Ainda não disponível para compra online. Remova para continuar.",
  "sem-livro":
    "Este extra acompanha o livro, um por exemplar. Ponha o livro no carrinho, ajuste a quantidade ou remova para continuar.",
};

export function CarrinhoContent() {
  const { resolvedLines, subtotalCents, hasUnavailableLine, setQuantity } = useCart();
  const { removed, removeLine, undoRemoval, undoRegionRef } = useUndoableRemoval();

  const undoNotice = <UndoNotice ref={undoRegionRef} removed={removed} onUndo={undoRemoval} />;

  if (resolvedLines.length === 0) {
    return <EmptyCartNotice>{undoNotice}</EmptyCartNotice>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl text-foreground sm:text-3xl">
        Carrinho
      </h1>

      <ul className="mt-8 flex flex-col">
        {resolvedLines.map((line) => (
          <li
            key={cartLineKey(line.type, line.slug)}
            className="mb-4 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-xl border border-border bg-card px-5 py-4"
          >
            <div>
              <p className="font-medium text-foreground">{line.title}</p>
              {!line.available ? (
                <p className="mt-1 text-xs text-destructive">{UNAVAILABLE_MESSAGE[line.unavailableReason]}</p>
              ) : null}
              <p className="mt-1 font-mono text-sm text-muted-foreground tabular-nums">
                {formatPrice(line.unitPriceCents)}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                Qtd.
                <QuantityInput
                  title={line.title}
                  quantity={line.quantity}
                  onCommit={(quantity) => setQuantity(line.type, line.slug, quantity)}
                />
              </label>
              <button
                type="button"
                aria-label={`Remover ${line.title}`}
                onClick={(event) => {
                  const row = event.currentTarget.closest("li");
                  if (row) void removeLine(line, row);
                }}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon-lg" }),
                  "text-muted-foreground hover:text-destructive",
                )}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {undoNotice}

      <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
        <span className="font-medium text-foreground">Subtotal</span>
        <span className="font-mono text-xl font-bold text-foreground tabular-nums">
          {formatPrice(subtotalCents)}
        </span>
      </div>

      {hasUnavailableLine ? (
        <p className="mt-4 text-sm text-destructive">
          Remova os itens indisponíveis do carrinho para continuar.
        </p>
      ) : null}

      {hasUnavailableLine ? (
        <span
          aria-disabled="true"
          className={cn(
            buttonVariants({ variant: "brand", size: "pill" }),
            "mt-6 w-full cursor-not-allowed justify-center opacity-50",
          )}
        >
          Finalizar pedido
        </span>
      ) : (
        <Link
          href="/checkout"
          className={cn(
            buttonVariants({ variant: "brand", size: "pill" }),
            "mt-6 w-full justify-center",
          )}
        >
          Finalizar pedido
        </Link>
      )}
    </div>
  );
}
