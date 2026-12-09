import { CoverFrame } from "@/components/book-cover/cover-frame";
import { StillCoverVideo } from "@/components/book-cover/still-cover-video";
import { FreeShippingTag } from "@/components/free-shipping-tag";
import { Price } from "@/components/price";
import type { Campaign } from "@/lib/data/schemas";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { CampaignCta } from "./campaign-cta";
import { StoryBlocks } from "./story-blocks";
import { StoryHeading } from "./story-heading";

type EditionChoice = NonNullable<NonNullable<Campaign["specialEdition"]>["choice"]>;

type CampaignEditionChoiceProps = {
  choice: EditionChoice;
  offers: readonly CampaignOffer[];
  isClosed: boolean;
};

/**
 * "Solar ou Lunar?": o texto de um lado e, do outro, as duas edições em cartões,
 * cada um com a capa, o preço e o botão dela — quem leu as duas histórias
 * decide aqui, sem voltar ao topo da página. As capas ficam paradas no quadro
 * frontal (`StillCoverVideo`): as duas já giram nas vitrines acima, e aqui
 * servem para comparar.
 */
export function CampaignEditionChoice({ choice, offers, isClosed }: CampaignEditionChoiceProps) {
  return (
    <section className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-16">
        <div>
          <StoryHeading>{choice.heading}</StoryHeading>
          <StoryBlocks
            blocks={choice.body}
            label={choice.heading}
            preview={choice.preview}
            className="mt-6"
          />
        </div>

        <ul className="grid gap-6 sm:grid-cols-2">
          {offers.map((offer) => (
            <li
              key={offer.book.slug}
              className="flex flex-col items-center rounded-[28px] border border-border bg-card p-6 text-center shadow-sm"
            >
              <CoverFrame
                title={offer.book.title}
                alt={offer.book.coverAlt}
                video={offer.book.coverVideo}
                className="w-40 sm:w-48"
              >
                {(video) => <StillCoverVideo video={video} />}
              </CoverFrame>

              <h3 className="mt-4 font-display text-xl text-foreground">{offer.name}</h3>
              {offer.note ? (
                <p className="mt-1 whitespace-pre-line text-sm text-foreground/60">{offer.note}</p>
              ) : null}

              {/* `mt-auto`: a linha de apoio tem alturas diferentes em cada
                  cartão, e preço e botão têm que ficar alinhados. */}
              <div className="mt-auto w-full pt-5">
                <div className="mb-5 flex flex-col items-center gap-2">
                  <Price
                    layout="stacked"
                    amount={offer.book.price.amount}
                    originalAmount={offer.book.originalPrice?.amount}
                    className="text-2xl font-bold"
                  />
                  {offer.book.freeShipping ? <FreeShippingTag /> : null}
                </div>
                <CampaignCta
                  book={offer.book}
                  label={offer.ctaLabel}
                  isClosed={isClosed}
                  isFullWidth
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
