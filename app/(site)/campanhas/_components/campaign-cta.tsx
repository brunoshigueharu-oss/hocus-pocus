import { BookPurchaseAction } from "@/components/book-purchase-action";
import { PurchaseNotice } from "@/components/purchase-notice";
import type { Book } from "@/lib/data/schemas";

type CampaignCtaProps = {
  book: Book;
  label: string;
  /** `status` "encerrada": nada mais vai ao carrinho, fica o aviso. */
  isClosed: boolean;
  /** Ocupa a largura da coluna (ver `AddToCartButton`). */
  isFullWidth?: boolean;
};

/**
 * O botão de compra de um título dentro da campanha — o mesmo em todos os
 * pontos da página (barra de arrecadação, vitrine, galeria, edição especial,
 * escolha entre as capas, fechamento), para o mesmo rótulo fazer sempre a
 * mesma coisa e somar no mesmo item do carrinho. Campanha encerrada troca o
 * botão pelo aviso; título esgotado vira pílula dentro do `BookPurchaseAction`.
 */
export function CampaignCta({ book, label, isClosed, isFullWidth = false }: CampaignCtaProps) {
  if (isClosed) {
    return <CampaignClosedNotice isFullWidth={isFullWidth} />;
  }

  return <BookPurchaseAction book={book} label={label} isFullWidth={isFullWidth} />;
}

/** O aviso que fica no lugar dos botões depois que a campanha encerra. */
export function CampaignClosedNotice({
  isFullWidth = false,
  className,
}: {
  isFullWidth?: boolean;
  className?: string;
}) {
  return (
    <PurchaseNotice isFullWidth={isFullWidth} className={className}>
      Campanha encerrada
    </PurchaseNotice>
  );
}
