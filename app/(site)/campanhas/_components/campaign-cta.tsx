import { BookPurchaseAction } from "@/components/book-purchase-action";
import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type CampaignCtaProps = {
  book: Book;
  label: string;
  /** `status` "encerrada": nada mais vai ao carrinho, fica o aviso. */
  isClosed: boolean;
  className?: string;
};

/**
 * O botão de compra de um título dentro da campanha — o mesmo em todos os
 * pontos da página (barra de arrecadação, vitrine, galeria, edição especial),
 * para "Reservar exemplar" fazer sempre a mesma coisa. Campanha encerrada
 * troca o botão pelo aviso; título esgotado ou ainda sem produto na Wix já vira
 * pílula dentro do `BookPurchaseAction`.
 */
export function CampaignCta({ book, label, isClosed, className }: CampaignCtaProps) {
  if (isClosed) {
    return (
      <p
        className={cn(
          "flex h-11 items-center justify-center rounded-full border border-border px-7 text-sm font-medium text-muted-foreground",
          className,
        )}
      >
        Campanha encerrada
      </p>
    );
  }

  return <BookPurchaseAction book={book} label={label} className={className} />;
}
