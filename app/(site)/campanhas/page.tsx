import type { Metadata } from "next";

import { ParallaxSection } from "@/components/parallax-section";

import { getCampaign } from "./_data-access/get-campaign";
import { CampaignBanner } from "./_components/campaign-banner";
import { CampaignProgress } from "./_components/campaign-progress";
import { CampaignAuthors } from "./_components/campaign-authors";
import { CampaignBooks } from "./_components/campaign-books";
import { CampaignClosing } from "./_components/campaign-closing";
import { CampaignEdition } from "./_components/campaign-edition";
import { CampaignGallerySection } from "./_components/campaign-gallery-section";
import { CampaignShowcase } from "./_components/campaign-showcase";
import { CampaignSpecialEdition } from "./_components/campaign-special-edition";
import { CampaignStorySection } from "./_components/campaign-story-section";

/**
 * ============================================================================
 * PÁGINA DE CAMPANHAS
 * ============================================================================
 *
 * Hocus Pocus roda uma campanha por vez: `/campanhas` é a única página do
 * módulo, sem listagem nem rota dinâmica — ela renderiza direto o registro
 * único de `lib/data/campaigns.ts`. Trocar de campanha é editar aquele
 * arquivo; nada aqui muda.
 *
 * Estrutura, seguindo o "campanha-detalhe-desktop" do Figma (node 211:1340):
 *
 *   _data-access/get-campaign.ts   resolve a campanha, o título principal e
 *                                  o que a página deriva deles
 *   _lib/funding.ts                cálculo da barra de arrecadação
 *   _lib/countdown.ts              conta de dias do prazo (pura, testada)
 *   _components/campaign-banner    faixa de abertura (arte ou cor do universo)
 *   _components/campaign-progress  arrecadação, prazo, botões de compra e a
 *                                  chamada de abertura
 *   _components/campaign-showcase  "Sobre o projeto": a vitrine do exemplar,
 *                                  com a trama
 *   components/parallax-section    faixa de parallax do título principal,
 *                                  como divisor full-width
 *   _components/campaign-authors   o texto sobre a dupla e, abaixo, "Sobre os
 *                                  Autores"
 *   _components/campaign-story-section
 *                                  de onde vem a obra (coluna única)
 *   _components/campaign-gallery-section
 *                                  as páginas internas e o CTA que fecha
 *   _components/campaign-edition   para quem é a edição + ficha técnica
 *   _components/campaign-books     demais títulos citados (fora do Figma)
 *   _components/campaign-special-edition
 *                                  faixa de vídeo da variante noturna, a
 *                                  edição limitada e a escolha entre as duas
 *                                  capas (`campaign-edition-choice`)
 *   _components/campaign-closing   os textos que fecham a página, terminando
 *                                  nos botões de compra
 *
 *   _components/campaign-offers    os botões das edições, com nome e preço
 *   _components/campaign-cta       o botão de compra, igual em toda a página
 *   _components/story-blocks       o corpo de todo texto da editora
 *                                  (parágrafo com ênfase, destaque, lista)
 *
 * A ordem das seções de texto é a do documento da editora.
 *
 * Decisões que valem manter ao evoluir a página:
 *
 * 1. Nada de dado duplicado. Ficha técnica, autor, parallax e galeria saem do
 *    título principal (`campaign.bookSlug`) em `lib/data/books`; a campanha só
 *    acrescenta o que é dela — meta, arrecadação, apoiadores e o texto do
 *    projeto. Pelo mesmo motivo a antiga seção "O criador" saiu (2026-09): a
 *    bio do autor vive em "Sobre os Autores" (`campaign-authors`), no mesmo
 *    bloco da página de livro.
 * 2. Toda campanha tem um título principal (o schema exige). As seções
 *    opcionais decidem sozinhas se renderizam: campanha sem meta não tem
 *    barra, sem texto a seção some ou fica só com o que vem do livro.
 * 3. A página é estática: o que depende da data de hoje (o contador de dias)
 *    roda no cliente, e o que decide compra (`status`) é dado explícito.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { campaign } = await getCampaign();

  return {
    title: campaign.title,
    description: campaign.description.slice(0, 155),
  };
}

export default async function CampanhasPage() {
  const {
    campaign,
    book,
    otherBooks,
    specialEdition,
    offers,
    gallery,
    isSpecsEstimated,
    isClosed,
    canBuyBook,
  } = await getCampaign();

  return (
    <>
      <CampaignBanner campaign={campaign} />
      <CampaignProgress campaign={campaign} offers={offers} isClosed={isClosed} />
      <CampaignShowcase campaign={campaign} book={book} isClosed={isClosed} />
      <ParallaxSection layers={book.parallax ?? []} mobileAnchor={book.parallaxMobileAnchor} />
      <CampaignAuthors section={campaign.authors} book={book} />
      {campaign.world ? <CampaignStorySection section={campaign.world} /> : null}
      <CampaignGallerySection
        campaign={campaign}
        book={book}
        gallery={gallery}
        canBuyBook={canBuyBook}
      />
      <CampaignEdition section={campaign.edition} book={book} isSpecsEstimated={isSpecsEstimated} />
      <CampaignBooks books={otherBooks} />
      <CampaignSpecialEdition
        specialEdition={specialEdition}
        offers={offers}
        isClosed={isClosed}
      />
      <CampaignClosing sections={campaign.closing} offers={offers} isClosed={isClosed} />
    </>
  );
}
