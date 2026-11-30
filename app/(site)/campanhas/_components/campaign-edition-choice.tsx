import { CoverFrame } from "@/components/book-cover/cover-frame";
import { StillCoverVideo } from "@/components/book-cover/still-cover-video";
import type { Campaign } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { CampaignCta } from "./campaign-cta";
import { StoryBlocks } from "./story-blocks";

type EditionChoice = NonNullable<NonNullable<Campaign["specialEdition"]>["choice"]>;

type CampaignEditionChoiceProps = {
  choice: EditionChoice;
  offers: readonly CampaignOffer[];
  isClosed: boolean;
};

/**
 * "Sol ou Lua?": as duas edições lado a lado, cada cartão com a capa, o preço
 * e o botão dela — quem leu as duas histórias decide aqui, sem voltar ao topo
 * da página. As capas ficam paradas no quadro frontal (`StillCoverVideo`): as
 * duas já giram nas vitrines acima, e aqui servem para comparar.
 */
export function CampaignEditionChoice({ choice, offers, isClosed }: CampaignEditionChoiceProps) {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance font-display text-2xl text-foreground sm:text-3xl">
            {choice.heading}
          </h2>
          <StoryBlocks blocks={choice.body} highlightAlign="center" className="mt-8 text-balance" />
        </div>

        <ul className="mx-auto mt-12 grid max-w-3xl gap-6 sm:grid-cols-2">
          {offers.map((offer) => (
            <li
              key={offer.book.slug}
              className="flex flex-col items-center rounded-xl border border-border bg-card p-6 text-center sm:p-8"
            >
              <CoverFrame
                title={offer.book.title}
                alt={offer.book.coverAlt}
                video={offer.book.coverVideo}
                className="w-40 sm:w-48"
              >
                {(video) => <StillCoverVideo video={video} />}
              </CoverFrame>

              <h3 className="mt-6 font-display text-xl text-foreground">{offer.name}</h3>
              {offer.note ? (
                <p className="mt-1 whitespace-pre-line text-sm text-foreground/60">{offer.note}</p>
              ) : null}

              {/* `mt-auto`: a linha de apoio tem alturas diferentes em cada
                  cartão, e preço e botão têm que ficar alinhados. */}
              <div className="mt-auto w-full pt-5">
                <p className="mb-5 font-mono text-2xl font-bold text-foreground tabular-nums">
                  {formatPrice(offer.book.price.amount)}
                </p>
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

        {choice.outro.length > 0 ? (
          <StoryBlocks
            blocks={choice.outro}
            highlightAlign="center"
            className="mx-auto mt-12 max-w-3xl text-balance text-center"
          />
        ) : null}
      </div>
    </section>
  );
}
