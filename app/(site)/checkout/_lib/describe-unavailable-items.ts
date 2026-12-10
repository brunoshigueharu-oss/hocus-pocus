import type { CheckoutItemsUnavailableError, UnavailableItemsReason } from "@/lib/wix/ecom";

/** O que o aviso precisa saber de cada linha que foi para o checkout. */
type CheckoutLine = { wixProductId: string; title: string };

/** Quando a Wix não diz quais itens recusou (ou eles não estão entre as
 * linhas enviadas), o aviso fica no geral. */
const UNKNOWN_ITEM_PROBLEM: Record<UnavailableItemsReason, string> = {
  "not-in-catalog": "Um item do carrinho não está mais à venda.",
  "insufficient-inventory": "Não há estoque suficiente para um item do carrinho.",
};

/**
 * O aviso para quem teve o carrinho recusado pela Wix por estoque ou por um
 * produto que saiu da loja: diz qual item e o que fazer, em vez do genérico
 * "tente novamente", que só levaria à mesma recusa.
 */
export function describeUnavailableItems(
  error: CheckoutItemsUnavailableError,
  lines: readonly CheckoutLine[],
): string {
  const problems = new Set(
    error.items.flatMap((item) => {
      const title = lines.find((line) => line.wixProductId === item.catalogItemId)?.title;
      return title ? [describeItemProblem(error.reason, title, item.availableQuantity)] : [];
    }),
  );
  const summary = problems.size > 0 ? [...problems].join(" ") : UNKNOWN_ITEM_PROBLEM[error.reason];
  return `${summary} Ajuste o carrinho para continuar.`;
}

function describeItemProblem(
  reason: UnavailableItemsReason,
  title: string,
  availableQuantity: number | undefined,
): string {
  if (reason === "not-in-catalog") return `“${title}” não está mais à venda.`;
  if (availableQuantity === undefined) return `Não há estoque suficiente de “${title}”.`;
  if (availableQuantity === 0) return `“${title}” esgotou.`;
  if (availableQuantity === 1) return `Só resta 1 unidade de “${title}”.`;
  return `Só restam ${availableQuantity} unidades de “${title}”.`;
}
