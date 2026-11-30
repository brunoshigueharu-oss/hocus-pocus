import type { Metadata } from "next";

import { ParallaxSection } from "@/components/parallax-section";

import { getCampaign } from "./_data-access/get-campaign";
import { CampaignBanner } from "./_components/campaign-banner";
import { CampaignProgress } from "./_components/campaign-progress";
import { CampaignBookDetails } from "./_components/campaign-book-details";
import { CampaignBooks } from "./_components/campaign-books";
import { CampaignGallerySection } from "./_components/campaign-gallery-section";
import { CampaignShowcase } from "./_components/campaign-showcase";
import { CampaignSpecialEdition } from "./_components/campaign-special-edition";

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
 *   _components/campaign-progress  arrecadação, prazo e CTA
 *   _components/campaign-showcase  "Sobre o projeto": a vitrine do exemplar
 *   components/parallax-section    faixa de parallax do título principal,
 *                                  como divisor full-width
 *   _components/campaign-book-details
 *                                  o mesmo bloco das páginas de livro:
 *                                  "O Livro" + "Sobre o Autor" + ficha técnica
 *   _components/campaign-gallery-section
 *                                  as páginas internas e o CTA que fecha
 *   _components/campaign-books     demais títulos citados (fora do Figma)
 *   _components/campaign-special-edition
 *                                  faixa de vídeo da variante noturna +
 *                                  edição limitada do título, fechando a
 *                                  página (fora do Figma)
 *   _components/campaign-cta       o botão de compra, igual em toda a página
 *
 * Decisões que valem manter ao evoluir a página:
 *
 * 1. Nada de dado duplicado. Ficha técnica, autor, parallax e galeria saem do
 *    título principal (`campaign.bookSlug`) em `lib/data/books`; a campanha só
 *    acrescenta o que é dela — meta, arrecadação, apoiadores e o texto do
 *    projeto. Pelo mesmo motivo a antiga seção "O criador" saiu (2026-09): a
 *    bio do autor vive em "Sobre o Autor", dentro do `campaign-book-details`,
 *    no mesmo formato da página de livro.
 * 2. Toda campanha tem um título principal (o schema exige). As seções
 *    opcionais decidem sozinhas se renderizam: campanha sem meta não tem
 *    barra, autor sem bio mostra só o nome, sem galeria a seção some.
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
    intro,
    storyParagraphs,
    gallery,
    isSpecsEstimated,
    isClosed,
    canBuyBook,
  } = await getCampaign();

  return (
    <>
      <CampaignBanner campaign={campaign} />
      <CampaignProgress campaign={campaign} book={book} intro={intro} isClosed={isClosed} />
      <CampaignShowcase
        campaign={campaign}
        book={book}
        storyParagraphs={storyParagraphs}
        isClosed={isClosed}
      />
      <ParallaxSection layers={book.parallax ?? []} mobileAnchor={book.parallaxMobileAnchor} />
      <CampaignBookDetails campaign={campaign} book={book} isSpecsEstimated={isSpecsEstimated} />
      <CampaignGallerySection
        campaign={campaign}
        book={book}
        gallery={gallery}
        canBuyBook={canBuyBook}
      />
      <CampaignBooks books={otherBooks} />
      <CampaignSpecialEdition specialEdition={specialEdition} isClosed={isClosed} />
    </>
  );
}
