import { z } from "zod";

import { removePurchasedLines } from "./cart-context";
import { parseCartLines, type CartLine } from "./cart-line";

const STORAGE_KEY = "hocus-pocus:pending-checkout";

type PendingCheckout = {
  checkoutId: string;
  lines: CartLine[];
};

/** O registro como está gravado; cada linha é validada à parte
 * (`parseCartLines`). */
const storedPendingCheckoutSchema = z.object({
  checkoutId: z.string(),
  lines: z.array(z.unknown()),
});

function readPendingCheckout(): PendingCheckout | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const stored = raw ? storedPendingCheckoutSchema.safeParse(JSON.parse(raw)).data : undefined;
    return stored ? { checkoutId: stored.checkoutId, lines: parseCartLines(stored.lines) } : null;
  } catch {
    // storage desabilitado ou JSON corrompido: não há checkout pendente
    return null;
  }
}

/**
 * Guarda o que está indo para o pagamento, junto do `checkoutId` da Wix.
 * É o que permite, na volta, tirar do carrinho só o que foi comprado — e só
 * quando o pedido confirmado é mesmo deste checkout. Um checkout novo
 * substitui o anterior: só o último pode voltar confirmado.
 *
 * Storage desabilitado ou cheio é ignorado: isto roda com o checkout da Wix
 * já criado, logo antes do redirecionamento, e não pode impedir o pagamento.
 * Sem o registro, a volta só deixa de descontar o carrinho.
 */
export function savePendingCheckout(checkoutId: string, lines: readonly CartLine[]) {
  const pending: PendingCheckout = {
    checkoutId,
    lines: lines.map(({ type, slug, quantity }) => ({ type, slug, quantity })),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  } catch {
    // ignora storage desabilitado/cheio
  }
}

/**
 * Concilia o carrinho com um pedido confirmado: desconta as linhas guardadas
 * no início do checkout `checkoutId` e descarta o registro. Devolve `false`
 * sem tocar no carrinho quando não há checkout pendente com esse id — é o
 * caso de reabrir uma confirmação antiga ou já conciliada, o que torna a
 * operação idempotente.
 */
export function reconcilePendingCheckout(checkoutId: string): boolean {
  const pending = readPendingCheckout();
  if (!pending || pending.checkoutId !== checkoutId) return false;
  // Remove o registro antes de mexer no carrinho: se algo falhar no meio, o
  // pior caso é sobrar item no carrinho, nunca descontar duas vezes.
  window.localStorage.removeItem(STORAGE_KEY);
  removePurchasedLines(pending.lines);
  return true;
}
