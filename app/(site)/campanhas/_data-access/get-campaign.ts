import { BOOKS_BY_SLUG } from "@/lib/data/books";
import { CAMPAIGN } from "@/lib/data/campaigns";
import type { Book, Campaign } from "@/lib/data/schemas";

export type CampaignDetail = {
  campaign: Campaign;
  /**
   * Título principal da campanha — o primeiro de `relatedBookSlugs`. É dele
   * que a página tira ficha técnica, criador e páginas internas, em vez de
   * duplicar esses dados no registro da campanha.
   *
   * `undefined` quando a campanha não aponta para nenhum livro (evento sem
   * título associado, por exemplo): as seções dependentes somem.
   */
  primaryBook: Book | undefined;
  /** Demais títulos citados, na ordem de `relatedBookSlugs`. */
  otherBooks: readonly Book[];
  /**
   * Título da edição especial (`campaign.specialEdition`), quando a campanha
   * tem uma. `undefined` quando não tem — a seção do fim da página some.
   */
  specialEditionBook: Book | undefined;
  /**
   * Parágrafo de abertura da campanha (`about[0]`), lido logo abaixo do CTA
   * de `campaign-progress`. Sem `about`, é a `description`.
   */
  intro: string;
  /**
   * Texto da vitrine "Sobre o projeto". Com título principal, abre pela
   * premissa — a sinopse dele, lida de `lib/data/books` em vez de copiada
   * para a campanha (ou a `description`, se ele ainda não tiver sinopse) — e
   * emenda o parágrafo de ambientação da campanha (`about[1]`). Sem título,
   * sobra só esse parágrafo.
   */
  storyParagraphs: readonly string[];
  /** Amostras do miolo: as da campanha ou, sem elas, a galeria do título principal. */
  gallery: NonNullable<Campaign["gallery"]>;
  /**
   * A ficha técnica ainda é estimativa: só enquanto o exemplar não foi
   * impresso — numa campanha de evento ou assinatura o livro já existe, com
   * ficha fechada.
   */
  isSpecsEstimated: boolean;
};

export async function getCampaign(): Promise<CampaignDetail> {
  const books = CAMPAIGN.relatedBookSlugs.flatMap((bookSlug) => {
    const book = BOOKS_BY_SLUG.get(bookSlug);
    return book ? [book] : [];
  });

  const primaryBook = books.at(0);
  const specialEditionSlug = CAMPAIGN.specialEdition?.bookSlug;
  const [intro, ...ambience] = CAMPAIGN.about ?? [CAMPAIGN.description];

  return {
    campaign: CAMPAIGN,
    primaryBook,
    otherBooks: books.slice(1),
    specialEditionBook: specialEditionSlug
      ? BOOKS_BY_SLUG.get(specialEditionSlug)
      : undefined,
    intro,
    storyParagraphs: primaryBook
      ? [primaryBook.synopsis ?? CAMPAIGN.description, ...ambience]
      : ambience,
    gallery: CAMPAIGN.gallery ?? primaryBook?.gallery ?? [],
    isSpecsEstimated:
      CAMPAIGN.status !== "encerrada" &&
      (CAMPAIGN.kind === "pre-venda" || CAMPAIGN.kind === "lancamento"),
  };
}
