import { EmphasizedText } from "@/components/emphasized-text";
import { ReadMore } from "@/components/read-more";
import { Badge } from "@/components/ui/badge";
import type { StoryBlock } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type StoryBlocksProps = {
  blocks: readonly StoryBlock[];
  /** Título do trecho: é o que o "Leia mais" diz para leitor de tela. */
  label: string;
  /** Quantos blocos ficam à mostra antes do "Leia mais". Sem ele, o texto inteiro. */
  preview?: number;
  className?: string;
};

/**
 * O corpo de um texto da editora, no mesmo corpo de leitura das seções da
 * página de livro: um tamanho só, uma cor só e o "Leia mais" sempre no fim.
 */
export function StoryBlocks({ blocks, label, preview = blocks.length, className }: StoryBlocksProps) {
  const visible = blocks.slice(0, preview);
  const hidden = blocks.slice(preview);

  return (
    <div className={cn("flex flex-col gap-6 font-serif leading-relaxed text-muted-foreground", className)}>
      {visible.map(renderBlock)}
      {hidden.length > 0 ? (
        // Margem negativa: a altura de toque do botão já é o respiro dele.
        <ReadMore label={label} className="-mt-6">
          <div className="flex flex-col gap-6 pt-6">{hidden.map(renderBlock)}</div>
        </ReadMore>
      ) : null}
    </div>
  );
}

function renderBlock(block: StoryBlock) {
  if (typeof block === "string") {
    // `whitespace-pre-line`: as frases curtas que o documento empilha ("É a
    // mesma obra. / É o mesmo universo.") são um bloco só com quebras de linha —
    // um parágrafo para cada abriria um buraco entre elas.
    return (
      <p key={block} className="whitespace-pre-line">
        <EmphasizedText text={block} />
      </p>
    );
  }

  return (
    <ul key={block.list.join()} className="flex flex-wrap gap-2">
      {block.list.map((item) => (
        <li key={item}>
          <Badge variant="secondary">{item}</Badge>
        </li>
      ))}
    </ul>
  );
}
