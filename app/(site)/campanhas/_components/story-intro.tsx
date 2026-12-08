import type { StorySection } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

import { StoryBlocks } from "./story-blocks";
import { StoryHeading } from "./story-heading";

type StoryIntroProps = {
  section: StorySection;
  className?: string;
};

/**
 * Trecho sem mídia ao lado: o título numa coluna e o texto na outra, na mesma
 * grade das seções com imagem — a página inteira lê pelas mesmas duas margens.
 */
export function StoryIntro({ section, className }: StoryIntroProps) {
  const { heading, body, preview } = section;

  return (
    <div className={cn("grid gap-x-16 gap-y-6 lg:grid-cols-2 lg:items-baseline", className)}>
      <StoryHeading>{heading}</StoryHeading>
      <StoryBlocks blocks={body} label={heading} preview={preview} />
    </div>
  );
}
