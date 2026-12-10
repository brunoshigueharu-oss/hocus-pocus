import type { Metadata } from "next";

import { ParallaxSection } from "@/components/parallax-section";

import { getCampaign } from "./_data-access/get-campaign";
import { CampaignBanner } from "./_components/campaign-banner";
import { CampaignProgress } from "./_components/campaign-progress";
import { CampaignAbout } from "./_components/campaign-about";
import { CampaignBooks } from "./_components/campaign-books";
import { CampaignEdition } from "./_components/campaign-edition";
import { CampaignFinale } from "./_components/campaign-finale";
import { CampaignGallerySection } from "./_components/campaign-gallery-section";
import { CampaignShowcase } from "./_components/campaign-showcase";
import { CampaignSpecialEdition } from "./_components/campaign-special-edition";
import { CampaignStorySection } from "./_components/campaign-story-section";
import { CampaignVideoDivider } from "./_components/campaign-video-divider";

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
 * Estrutura, seguindo o "campanha-detalhe-desktop" do Figma (node 211:1340) no
 * topo e a página de livro (`catalogo/[slug]`) daí para baixo:
 *
 *   _data-access/get-campaign.ts   resolve a campanha, o título principal e
 *                                  o que a página deriva deles
 *   _lib/funding.ts                cálculo da barra de arrecadação
 *   _lib/countdown.ts              conta de dias do prazo (pura, testada)
 *   _components/campaign-banner    faixa de abertura (arte ou cor do universo)
 *   _components/campaign-progress  arrecadação, prazo e botões de compra
 *   _components/campaign-showcase  "Sobre o projeto": a vitrine do exemplar,
 *                                  com a trama — o hero da página de livro
 *   components/parallax-section    faixa de parallax do título principal,
 *                                  como divisor full-width
 *   _components/campaign-about     "O Livro" + "Sobre os Autores", o mesmo bloco
 *                                  que vem depois do parallax na página de livro
 *   _components/campaign-story-section
 *                                  trecho de texto com imagem ou vídeo ao lado
 *                                  (ou, sem mídia, título de um lado e texto do
 *                                  outro — `story-intro`)
 *   _components/campaign-video-divider
 *                                  faixa de vídeo entre as seções (banner
 *                                  Solar aqui; o da Lua abre a edição especial)
 *   _components/campaign-gallery-section
 *                                  as páginas internas e o CTA que fecha
 *   _components/campaign-edition   para quem é a edição + ficha técnica
 *   _components/campaign-books     demais títulos citados (fora do Figma)
 *   _components/campaign-special-edition
 *                                  faixa de vídeo, a edição limitada, os textos
 *                                  que a aprofundam e a escolha entre as duas
 *                                  capas (`campaign-edition-choice`)
 *   _components/campaign-finale    o convite que fecha a página, com os botões
 *
 *   _components/campaign-offers    os botões das edições, com nome e preço
 *   _components/campaign-cta       o botão de compra, igual em toda a página
 *   _components/story-heading      o título de todo trecho da editora
 *   _components/story-blocks       o corpo dele (parágrafos e etiquetas), com o
 *                                  resto atrás do "Leia mais"
 *
 * A página lê como uma página de livro: mesma grade, mesmos corpos, sem ênfase
 * no meio do texto. A ordem dos trechos é a do documento da editora. O ritmo —
 * quanto texto aparece de cada vez, a mídia trocando de lado, as faixas de
 * respiro — está em
 * docs/superpowers/specs/2026-11-30-campanha-ritmo-visual-design.md.
 *
 * Decisões que valem manter ao evoluir a página:
 *
 * 1. Nada de dado duplicado. Ficha técnica, autor, parallax e galeria saem do
 *    título principal (`campaign.bookSlug`) em `lib/data/books`; a campanha só
 *    acrescenta o que é dela — meta, arrecadação, apoiadores e o texto do
 *    projeto. Pelo mesmo motivo a antiga seção "O criador" saiu (2026-09): a
 *    bio do autor vive em "Sobre os Autores" (`campaign-about`), no mesmo
 *    bloco da página de livro.
 * 2. Toda campanha tem um título principal (o schema exige). As seções
 *    opcionais decidem sozinhas se renderizam: campanha sem meta não tem
 *    barra, sem texto a seção some ou fica só com o que vem do livro.
 * 3. A página é estática e se refaz a cada 5 minutos (`revalidate`), para a
 *    barra somar as vendas da loja: o que depende da data de hoje (o contador
 *    de dias) roda no cliente, e o que decide compra (`status`) é dado
 *    explícito.
 */

/** A página se refaz a cada 5 minutos para a barra somar as vendas novas
 * (`_data-access/get-campaign.ts`). Fica estática entre uma vez e outra. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { campaign } = await getCampaign();

  return {
    title: campaign.title,
    description: campaign.description.slice(0, 155),
    alternates: { canonical: "/campanhas" },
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
      <CampaignAbout campaign={campaign} book={book} />
      {campaign.authors ? <CampaignStorySection section={campaign.authors} /> : null}
      {campaign.interlude ? <CampaignVideoDivider banner={campaign.interlude} /> : null}
      {campaign.world ? <CampaignStorySection section={campaign.world} mediaSide="start" /> : null}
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
      {campaign.closing.map((section) => (
        <CampaignStorySection key={section.heading} section={section} />
      ))}
      <CampaignFinale finale={campaign.finale} offers={offers} isClosed={isClosed} />
    </>
  );
}
