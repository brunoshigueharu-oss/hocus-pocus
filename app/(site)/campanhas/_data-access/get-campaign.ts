import { isPurchasable } from "@/lib/data/book-availability";
import { getBookBySlugOrThrow } from "@/lib/data/books";
import { CAMPAIGN } from "@/lib/data/campaigns";
import type { Book, Campaign } from "@/lib/data/schemas";

type SpecialEdition = NonNullable<Campaign["specialEdition"]>;

/** Uma edição à venda na campanha, pronta para virar botão. */
export type CampaignOffer = {
  book: Book;
  /** Como a edição é chamada na página ("Capa do Sol"). */
  name: string;
  /** Linha de apoio sob o nome, na escolha entre as edições. */
  note: string | undefined;
  ctaLabel: string;
};

export type CampaignDetail = {
  campaign: Campaign;
  /** Título principal (`campaign.bookSlug`): a página tira dele vitrine,
   * ficha técnica, autor, parallax e páginas internas, em vez de duplicar
   * esses dados no registro da campanha. */
  book: Book;
  /** Demais títulos citados, na ordem de `otherBookSlugs`. */
  otherBooks: readonly Book[];
  /** Edição especial com o título já resolvido; `undefined` quando a
   * campanha não tem uma — a seção do fim da página some. */
  specialEdition: (SpecialEdition & { book: Book }) | undefined;
  /** As edições à venda, na ordem da página: a do título principal e, quando
   * houver, a especial. */
  offers: readonly CampaignOffer[];
  /** Amostras do miolo: as da campanha ou, sem elas, a galeria do título. */
  gallery: NonNullable<Campaign["gallery"]>;
  /** A ficha técnica ainda é estimativa: só enquanto o exemplar não foi
   * impresso — numa campanha de evento ou assinatura o livro já existe. */
  isSpecsEstimated: boolean;
  /** `status` "encerrada": os CTAs de compra dão lugar ao aviso. */
  isClosed: boolean;
  /** O título principal está à venda (campanha aberta e título não esgotado).
   * Sem isso, a seção da galeria fecha sem CTA — o aviso já está na vitrine. */
  canBuyBook: boolean;
};

export async function getCampaign(): Promise<CampaignDetail> {
  const book = getBookBySlugOrThrow(CAMPAIGN.bookSlug);
  const isClosed = CAMPAIGN.status === "encerrada";
  const specialEdition = CAMPAIGN.specialEdition && {
    ...CAMPAIGN.specialEdition,
    book: getBookBySlugOrThrow(CAMPAIGN.specialEdition.bookSlug),
  };

  const offers: CampaignOffer[] = [
    {
      book,
      name: CAMPAIGN.editionName ?? book.title,
      note: specialEdition?.choice?.regularNote,
      ctaLabel: CAMPAIGN.ctaLabel,
    },
  ];
  if (specialEdition) {
    offers.push({
      book: specialEdition.book,
      name: specialEdition.name,
      note: specialEdition.choice?.specialNote,
      ctaLabel: specialEdition.ctaLabel,
    });
  }

  return {
    campaign: CAMPAIGN,
    book,
    otherBooks: CAMPAIGN.otherBookSlugs.map(getBookBySlugOrThrow),
    specialEdition,
    offers,
    gallery: CAMPAIGN.gallery ?? book.gallery ?? [],
    isSpecsEstimated:
      !isClosed && (CAMPAIGN.kind === "pre-venda" || CAMPAIGN.kind === "lancamento"),
    isClosed,
    canBuyBook: !isClosed && isPurchasable(book.status),
  };
}
