import type { ReactNode } from "react";

import { AddToCartButton } from "@/components/add-to-cart-button";
import { PurchaseNotice } from "@/components/purchase-notice";
import { isPurchasable, UNAVAILABLE_LABEL } from "@/lib/data/book-availability";
import type { Book } from "@/lib/data/schemas";

type BookPurchaseActionProps = {
  book: Book;
  /** Rótulo do botão de compra (ex.: "Comprar", "Reservar exemplar"). */
  label: string;
  addedLabel?: string;
  soldOutLabel?: string;
  /** Ação secundária ao lado do botão — ou da pílula de esgotado. */
  secondaryAction?: ReactNode;
  /** Ocupa a largura da coluna (ver `AddToCartButton`). */
  isFullWidth?: boolean;
  className?: string;
};

/**
 * A ação de compra de um exemplar em destaque: o botão de carrinho enquanto o
 * título pode ser comprado, ou a pílula "esgotado" no lugar dele.
 */
export function BookPurchaseAction({
  book,
  label,
  addedLabel = "Adicionado!",
  soldOutLabel = UNAVAILABLE_LABEL.esgotado,
  secondaryAction,
  isFullWidth = false,
  className,
}: BookPurchaseActionProps) {
  if (isPurchasable(book.status)) {
    return (
      <AddToCartButton
        type="book"
        slug={book.slug}
        label={label}
        addedLabel={addedLabel}
        secondaryAction={secondaryAction}
        isFullWidth={isFullWidth}
        className={className}
      />
    );
  }

  return (
    <>
      <PurchaseNotice isFullWidth={isFullWidth} className={className}>
        {soldOutLabel}
      </PurchaseNotice>
      {secondaryAction}
    </>
  );
}
