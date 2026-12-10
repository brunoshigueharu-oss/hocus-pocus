"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { FormStatus } from "@/components/form-status";
import { EmptyCartNotice } from "@/components/empty-cart-notice";
import { useCart } from "@/lib/cart/cart-context";
import { cartLineKey, type ResolvedCartLine } from "@/lib/cart/cart-line";
import { formatPrice } from "@/lib/format-price";
import { savePendingCheckout } from "@/lib/cart/pending-checkout";
import { CheckoutItemsUnavailableError, startWixCheckout } from "@/lib/wix/ecom";
import { AddressForm } from "./address-form";
import type { NewAddressInput } from "../_lib/checkout-schema";
import { describeUnavailableItems } from "../_lib/describe-unavailable-items";
import { toWixAddress } from "../_lib/to-wix-address";

/** Por que o pagamento não começou. `isCartProblem`: a Wix recusou itens do
 * carrinho (estoque, produto fora da loja), e a saída é ajustá-lo, não tentar
 * de novo. */
type CheckoutFailure = { message: string; isCartProblem: boolean };

export function CheckoutContent() {
  const { resolvedLines, subtotalCents, hasUnavailableLine } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState<CheckoutFailure | null>(null);

  // Quem volta do pagamento pelo botão do navegador pode receber esta página
  // do cache (bfcache) do jeito que saiu: botão travado em "Processando…". O
  // endereço digitado continua no formulário; só o envio volta a valer.
  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) setIsSubmitting(false);
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  if (resolvedLines.length === 0) {
    return <EmptyCartNotice />;
  }

  const purchasableLines = resolvedLines.filter(
    (line): line is Extract<ResolvedCartLine, { available: true }> => line.available,
  );

  async function handleSubmit(address: NewAddressInput) {
    setFailure(null);
    setIsSubmitting(true);
    try {
      const origin = window.location.origin;
      await startWixCheckout(
        purchasableLines.map((line) => ({ catalogItemId: line.wixProductId, quantity: line.quantity })),
        toWixAddress(address),
        { thankYouPageUrl: `${origin}/checkout/confirmacao`, postFlowUrl: `${origin}/checkout` },
        // Registra o que está indo para o pagamento: na volta, a confirmação
        // tira do carrinho só isso, e só se o pedido for deste checkout.
        (checkoutId) => savePendingCheckout(checkoutId, purchasableLines),
      );
      // Caminho feliz não retorna — window.location.href já navegou o browser.
    } catch (e) {
      console.error(e);
      setFailure(
        e instanceof CheckoutItemsUnavailableError
          ? { message: describeUnavailableItems(e, purchasableLines), isCartProblem: true }
          : { message: "Não foi possível iniciar o pagamento. Tente novamente.", isCartProblem: false },
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl text-foreground sm:text-3xl">
        Finalizar pedido
      </h1>

      <ul className="mt-8 flex flex-col gap-3">
        {resolvedLines.map((line) => (
          <li
            key={cartLineKey(line.type, line.slug)}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4"
          >
            <div>
              <p className="font-medium text-foreground">{line.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">Qtd. {line.quantity}</p>
            </div>
            <span className="font-mono text-sm text-muted-foreground tabular-nums">
              {formatPrice(line.unitPriceCents * line.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between border-t border-border pt-6">
        <span className="font-medium text-foreground">Subtotal</span>
        <span className="font-mono text-xl font-bold text-foreground tabular-nums">
          {formatPrice(subtotalCents)}
        </span>
      </div>

      {hasUnavailableLine ? (
        <div className="mt-8 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
          <p>Remova os itens indisponíveis no carrinho antes de continuar.</p>
          <Link href="/carrinho" className="mt-2 inline-block underline underline-offset-4">
            Voltar para o carrinho
          </Link>
        </div>
      ) : (
        <div className="mt-8">
          <AddressForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
          <div className="mt-4">
            <FormStatus result={failure && { ok: false, message: failure.message }} />
            {failure?.isCartProblem && (
              <Link
                href="/carrinho"
                className="mt-2 inline-block text-sm text-destructive underline underline-offset-4"
              >
                Voltar para o carrinho
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
