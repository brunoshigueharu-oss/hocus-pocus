import { resolveCartAvailability } from "@/lib/data/book-availability";
import { getBookBySlugOrThrow } from "@/lib/data/books";
import { CAMPAIGN } from "@/lib/data/campaigns";
import type { Book, Campaign } from "@/lib/data/schemas";

type SpecialEdition = NonNullable<Campaign["specialEdition"]>;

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
  /** Parágrafo lido logo abaixo do CTA de `campaign-progress`. */
  intro: string;
  /** Texto da vitrine "Sobre o projeto": abre pela premissa — a sinopse do
   * título principal, lida de `lib/data/books` em vez de copiada (ou a
   * `description`, se ele ainda não tiver sinopse) — e emenda a ambientação
   * da campanha. */
  storyParagraphs: readonly string[];
  /** Amostras do miolo: as da campanha ou, sem elas, a galeria do título. */
  gallery: NonNullable<Campaign["gallery"]>;
  /** A ficha técnica ainda é estimativa: só enquanto o exemplar não foi
   * impresso — numa campanha de evento ou assinatura o livro já existe. */
  isSpecsEstimated: boolean;
  /** `status` "encerrada": os CTAs de compra dão lugar ao aviso. */
  isClosed: boolean;
  /** O título principal pode ir ao carrinho agora (campanha aberta, título
   * não esgotado e com produto Wix). Sem isso, a seção da galeria fecha sem
   * CTA — o aviso de "esgotado"/"em breve" já está na vitrine. */
  canBuyBook: boolean;
};

export async function getCampaign(): Promise<CampaignDetail> {
  const book = getBookBySlugOrThrow(CAMPAIGN.bookSlug);
  const isClosed = CAMPAIGN.status === "encerrada";

  return {
    campaign: CAMPAIGN,
    book,
    otherBooks: CAMPAIGN.otherBookSlugs.map(getBookBySlugOrThrow),
    specialEdition: CAMPAIGN.specialEdition && {
      ...CAMPAIGN.specialEdition,
      book: getBookBySlugOrThrow(CAMPAIGN.specialEdition.bookSlug),
    },
    intro: CAMPAIGN.intro ?? CAMPAIGN.description,
    storyParagraphs: [
      book.synopsis ?? CAMPAIGN.description,
      ...(CAMPAIGN.ambience ? [CAMPAIGN.ambience] : []),
    ],
    gallery: CAMPAIGN.gallery ?? book.gallery ?? [],
    isSpecsEstimated:
      !isClosed && (CAMPAIGN.kind === "pre-venda" || CAMPAIGN.kind === "lancamento"),
    isClosed,
    canBuyBook: !isClosed && resolveCartAvailability(book.wixProductId, book.status).available,
  };
}
