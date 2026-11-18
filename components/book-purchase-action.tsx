import type { ReactNode } from "react";

import { AddToCartButton } from "@/components/add-to-cart-button";
import { isPurchasable } from "@/lib/data/book-availability";
import type { Book } from "@/lib/data/schemas";

type BookPurchaseActionProps = {
  book: Book;
  /** Rótulo do botão de compra (ex.: "Comprar", "Reservar exemplar"). */
  label: string;
  addedLabel?: string;
  soldOutLabel?: string;
  /** Ação secundária ao lado do botão — ou da pílula de esgotado. */
  secondaryAction?: ReactNode;
};

/**
 * A ação de compra de um exemplar em destaque: o botão de carrinho enquanto o
 * título pode ser comprado, ou a pílula "esgotado" no lugar dele.
 */
export function BookPurchaseAction({
  book,
  label,
  addedLabel = "Adicionado!",
  soldOutLabel = "Tiragem esgotada",
  secondaryAction,
}: BookPurchaseActionProps) {
  if (isPurchasable(book.status)) {
    return (
      <AddToCartButton
        type="book"
        slug={book.slug}
        label={label}
        addedLabel={addedLabel}
        secondaryAction={secondaryAction}
      />
    );
  }

  return (
    <>
      <span className="rounded-full border border-border px-7 py-3 text-sm font-medium text-muted-foreground">
        {soldOutLabel}
      </span>
      {secondaryAction}
    </>
  );
}
