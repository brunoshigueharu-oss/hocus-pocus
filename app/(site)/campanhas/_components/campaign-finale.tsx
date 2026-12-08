import type { Campaign } from "@/lib/data/schemas";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { CampaignOffers } from "./campaign-offers";
import { StoryHeading } from "./story-heading";

type CampaignFinaleProps = {
  finale: Campaign["finale"];
  offers: readonly CampaignOffer[];
  isClosed: boolean;
};

/**
 * O convite que fecha a página: de um lado o título, a chamada e os botões de
 * compra — quem leu até o fim não precisa voltar ao topo para reservar —; do
 * outro, um motivo por linha, com o fio da ficha técnica entre eles.
 *
 * No HTML os motivos vêm antes da chamada, que é a ordem do texto (e a do
 * celular); é a grade que os leva para a segunda coluna.
 */
export function CampaignFinale({ finale, offers, isClosed }: CampaignFinaleProps) {
  if (!finale) {
    return null;
  }

  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-6 px-4 py-16 font-serif leading-relaxed text-muted-foreground sm:px-6 sm:py-20 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <StoryHeading>{finale.heading}</StoryHeading>

        <ul className="divide-y divide-border lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {finale.reasons.map((reason) => (
            <li key={reason} className="py-5 first:pt-0 last:pb-0">
              {reason}
            </li>
          ))}
        </ul>

        <div>
          <p className="whitespace-pre-line">{finale.call}</p>
          <CampaignOffers offers={offers} isClosed={isClosed} className="mt-8" />
        </div>
      </div>
    </section>
  );
}
