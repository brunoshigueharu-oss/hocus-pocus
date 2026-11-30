import { Badge } from "@/components/ui/badge";
import type { BookStatus } from "@/lib/data/schemas";

const STATUS_LABEL: Record<BookStatus, string> = {
  disponivel: "Disponível",
  "pre-venda": "Pré-venda",
  esgotado: "Esgotado",
};

const STATUS_VARIANT: Record<BookStatus, "secondary" | "default" | "outline"> = {
  disponivel: "secondary",
  "pre-venda": "default",
  esgotado: "outline",
};

export function BookStatusBadge({ status }: { status: BookStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}
