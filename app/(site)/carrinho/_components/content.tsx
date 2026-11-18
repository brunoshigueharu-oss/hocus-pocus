"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { EmptyCartNotice } from "@/components/empty-cart-notice";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";
import { cartLineKey } from "@/lib/cart/cart-line";
import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

import { QuantityInput } from "./quantity-input";
import { UndoNotice } from "./undo-notice";
import { useUndoableRemoval } from "./use-undoable-removal";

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
                <p className="mt-1 text-xs text-destructive">
                  {line.unavailableReason === "esgotado"
                    ? "Esgotado. Remova para continuar."
                    : "Ainda não disponível para compra online. Remova para continuar."}
                </p>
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
            buttonVariants({ variant: "brand", size: "lg" }),
            "mt-6 h-11 w-full cursor-not-allowed justify-center rounded-full px-7 opacity-50",
          )}
        >
          Finalizar pedido
        </span>
      ) : (
        <Link
          href="/checkout"
          className={cn(
            buttonVariants({ variant: "brand", size: "lg" }),
            "mt-6 h-11 w-full justify-center rounded-full px-7",
          )}
        >
          Finalizar pedido
        </Link>
      )}
    </div>
  );
}
