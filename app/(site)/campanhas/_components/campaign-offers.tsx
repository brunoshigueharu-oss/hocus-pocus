import { Price } from "@/components/price";
import { cn } from "@/lib/utils";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { CampaignCta, CampaignClosedNotice } from "./campaign-cta";

type CampaignOffersProps = {
  offers: readonly CampaignOffer[];
  isClosed: boolean;
  className?: string;
};

/**
 * Os botões de compra da campanha, um por edição, cada um com o nome da capa e
 * o preço em cima — na barra de arrecadação e no fim da página. Ocupam a
 * largura da coluna: lado a lado quando há mais de uma edição, empilhados no
 * celular.
 *
 * O nome e o preço vão fora do botão de propósito: dentro, a pílula não
 * caberia numa linha nas telas estreitas.
 */
export function CampaignOffers({ offers, isClosed, className }: CampaignOffersProps) {
  if (isClosed) {
    return <CampaignClosedNotice isFullWidth className={className} />;
  }

  return (
    <ul
      className={cn("grid w-full gap-6 text-left", offers.length > 1 && "sm:grid-cols-2", className)}
    >
      {offers.map((offer) => (
        <li key={offer.book.slug}>
          <p className="mb-2 flex items-baseline justify-between gap-4 px-1 text-sm text-foreground">
            <span className="font-medium">{offer.name}</span>
            <Price
              amount={offer.book.price.amount}
              originalAmount={offer.book.originalPrice?.amount}
              className="font-bold"
            />
          </p>
          <CampaignCta book={offer.book} label={offer.ctaLabel} isClosed={false} isFullWidth />
        </li>
      ))}
    </ul>
  );
}
