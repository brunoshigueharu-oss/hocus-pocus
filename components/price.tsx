import { formatPrice } from "@/lib/format-price";
import { cn } from "@/lib/utils";

/** Onde o preço "de" fica em relação ao preço cobrado. Classes literais, não
 * montadas: o scanner do Tailwind só enxerga nomes completos (ver
 * `lib/tone.ts`). */
const LAYOUTS = {
  /** Na mesma linha, antes do preço: card da grade e linha de nome e preço. */
  inline: { root: "inline-flex flex-wrap items-baseline gap-x-2", original: "text-xs" },
  /** Em cima do preço, como no banner de combo: aberturas de livro e de
   * campanha e os cartões da escolha de edição. */
  stacked: { root: "inline-flex flex-col", original: "text-sm" },
} as const;

type PriceProps = {
  /** Preço cobrado, em centavos (ver `price.amount` no schema). */
  amount: number;
  /** Preço "de", em centavos: sai riscado junto do preço cobrado. */
  originalAmount?: number;
  layout?: keyof typeof LAYOUTS;
  /** Tamanho e peso do preço cobrado; o riscado tem tamanho próprio, menor. */
  className?: string;
};

/**
 * Preço de um item da loja, com o preço "de" riscado quando está em promoção.
 *
 * O risco é o `line-through` do próprio `<s>`, parado. O banner de combo anima
 * o traço (`ComboOriginalPrice`), mas este preço aparece em toda vitrine de
 * livro, inclusive na grade do catálogo, e um risco em loop em cada card
 * cansaria. O "De"/"Por" escondidos fazem o leitor de tela anunciar a
 * promoção, que de outro jeito só se vê.
 */
export function Price({ amount, originalAmount, layout = "inline", className }: PriceProps) {
  const { root, original } = LAYOUTS[layout];

  return (
    <span className={cn(root, "font-mono tabular-nums")}>
      {originalAmount !== undefined ? (
        <s className={cn(original, "text-muted-foreground")}>
          <span className="sr-only">De </span>
          {formatPrice(originalAmount)}
        </s>
      ) : null}
      <span className={cn("text-foreground", className)}>
        {originalAmount !== undefined ? <span className="sr-only">Por </span> : null}
        {formatPrice(amount)}
      </span>
    </span>
  );
}
