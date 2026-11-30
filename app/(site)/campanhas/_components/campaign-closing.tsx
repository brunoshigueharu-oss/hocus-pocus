import type { StorySection } from "@/lib/data/schemas";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { CampaignOffers } from "./campaign-offers";
import { CampaignStorySection } from "./campaign-story-section";

type CampaignClosingProps = {
  sections: readonly StorySection[];
  offers: readonly CampaignOffer[];
  isClosed: boolean;
};

/**
 * Os textos que fecham a campanha. O último termina nos botões de compra: quem
 * leu até o fim não precisa voltar ao topo para reservar.
 */
export function CampaignClosing({ sections, offers, isClosed }: CampaignClosingProps) {
  return sections.map((section, index) => (
    <CampaignStorySection key={section.heading} section={section}>
      {index === sections.length - 1 ? (
        <CampaignOffers offers={offers} isClosed={isClosed} className="mt-12" />
      ) : null}
    </CampaignStorySection>
  ));
}
