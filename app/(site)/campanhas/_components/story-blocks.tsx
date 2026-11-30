import { EmphasizedText } from "@/components/emphasized-text";
import type { StoryBlock } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type HighlightAlign = "start" | "center";

/**
 * A frase solta em destaque. Na coluna de leitura ela leva o fio dourado da
 * esquerda; na coluna centralizada, o próprio eixo já a separa do texto.
 */
const HIGHLIGHT_CLASS: Record<HighlightAlign, string> = {
  start: "border-l-2 border-accent pl-5",
  center: "text-center",
};

type StoryBlocksProps = {
  blocks: readonly StoryBlock[];
  highlightAlign?: HighlightAlign;
  className?: string;
};

/**
 * O corpo de um texto da editora: parágrafos com as ênfases do documento,
 * frases soltas em corpo maior e listas (ver `storyBlock` em
 * `lib/data/schemas.ts`).
 *
 * `whitespace-pre-line`: as frases curtas que o documento empilha ("É a mesma
 * obra. / É o mesmo universo.") são um bloco só com quebras de linha — um
 * parágrafo para cada abriria um buraco entre elas.
 */
export function StoryBlocks({ blocks, highlightAlign = "start", className }: StoryBlocksProps) {
  return (
    <div className={cn("flex flex-col gap-6 font-serif leading-relaxed text-foreground/70", className)}>
      {blocks.map((block) => {
        if (typeof block === "string") {
          return (
            <p key={block} className="whitespace-pre-line">
              <EmphasizedText text={block} />
            </p>
          );
        }

        if ("list" in block) {
          return (
            <ul key={block.list.join()} className="ml-5 flex list-disc flex-col gap-2">
              {block.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }

        return (
          <p
            key={block.highlight}
            className={cn(
              "text-balance font-display text-xl leading-snug text-foreground sm:text-2xl",
              HIGHLIGHT_CLASS[highlightAlign],
            )}
          >
            {/* Uma linha por bloco: assim o `text-balance` reparte cada frase
                por conta própria e nenhuma termina numa palavra sozinha. */}
            {block.highlight.split("\n").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
