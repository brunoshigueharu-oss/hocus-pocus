import type { ReactNode } from "react";

import type { StorySection } from "@/lib/data/schemas";

import { StoryBlocks } from "./story-blocks";

type CampaignStorySectionProps = {
  section: StorySection;
  /** O que fecha a seção, abaixo do texto (ex.: os botões de compra). */
  children?: ReactNode;
};

/**
 * Trecho do texto da campanha numa coluna só: o título no eixo da página e o
 * texto abaixo, na medida de leitura — o mesmo desenho da abertura da galeria.
 * O título é centralizado; os parágrafos não: várias linhas com as duas
 * margens soltas custam caro para ler.
 */
export function CampaignStorySection({ section, children }: CampaignStorySectionProps) {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-balance text-center font-display text-2xl text-foreground sm:text-3xl">
            {section.heading}
          </h2>
          <StoryBlocks blocks={section.body} highlightAlign="center" className="mt-8" />
          {children}
        </div>
      </div>
    </section>
  );
}
