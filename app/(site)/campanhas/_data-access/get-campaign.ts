import { isPurchasable } from "@/lib/data/book-availability";
import { getBookBySlugOrThrow } from "@/lib/data/books";
import { CAMPAIGN } from "@/lib/data/campaigns";
import type { Book, Campaign, CoverVideo } from "@/lib/data/schemas";

type SpecialEdition = NonNullable<Campaign["specialEdition"]>;

/** Uma edição à venda na campanha, pronta para virar botão. */
export type CampaignOffer = {
  book: Book;
  /** Como a edição é chamada na página ("Capa Solar"). */
  name: string;
  /** Linha de apoio sob o nome, na escolha entre as edições. */
  note: string | undefined;
  ctaLabel: string;
  /** A capa do cartão na escolha entre as edições: a frente do título ou,
   * quando a campanha pede, o verso da capa dupla. */
  cover: { video: CoverVideo | undefined; alt: string };
};

/**
 * O verso da capa dupla como se fosse a frente: o arquivo do verso com o zoom
 * da frente corrigido pelo dele (`back.scale`). O `back.offsetY` fica de fora
 * — é uma fração de ponto percentual, invisível num cartão parado.
 */
function getBackCover(book: Book, alt: string): CampaignOffer["cover"] {
  const back = book.coverVideo?.back;
  if (!book.coverVideo || !back) return { video: book.coverVideo, alt: book.coverAlt };

  const front = book.coverVideo;
  return {
    video: {
      src: back.src,
      fit: front.fit,
      scale: (front.scale ?? 1) * (back.scale ?? 1),
    },
    alt,
  };
}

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
      cover: { video: book.coverVideo, alt: book.coverAlt },
    },
  ];
  if (specialEdition) {
    offers.push({
      book: specialEdition.book,
      name: specialEdition.name,
      note: specialEdition.choice?.specialNote,
      ctaLabel: specialEdition.ctaLabel,
      cover: specialEdition.choice?.specialBackCoverAlt
        ? getBackCover(specialEdition.book, specialEdition.choice.specialBackCoverAlt)
        : { video: specialEdition.book.coverVideo, alt: specialEdition.book.coverAlt },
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
