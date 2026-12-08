import { AddToCartButton } from "@/components/add-to-cart-button";
import { PurchaseNotice } from "@/components/purchase-notice";
import type { CartItemType } from "@/lib/cart/cart-line";
import { UNAVAILABLE_LABEL, type CartAvailability } from "@/lib/data/book-availability";

type PurchaseActionProps = {
  type: CartItemType;
  slug: string;
  label: string;
  availability: CartAvailability;
  isFullWidth?: boolean;
};

/**
 * A ação de compra de um item que precisa de produto na Wix para ser vendido
 * (combo, item avulso): o botão de carrinho quando ele pode ir ao checkout, ou
 * a pílula com o motivo. Preencher o `wixProductId` do item basta para o botão
 * voltar.
 */
export function PurchaseAction({
  type,
  slug,
  label,
  availability,
  isFullWidth = false,
}: PurchaseActionProps) {
  if (!availability.available) {
    return (
      <PurchaseNotice isFullWidth={isFullWidth}>
        {UNAVAILABLE_LABEL[availability.unavailableReason]}
      </PurchaseNotice>
    );
  }

  return (
    <AddToCartButton
      type={type}
      slug={slug}
      label={label}
      addedLabel="Adicionado!"
      isFullWidth={isFullWidth}
    />
  );
}
