"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

import { useCart } from "@/lib/cart/cart-context";
import { cartLineKey, type ResolvedCartLine } from "@/lib/cart/cart-line";
import { animateUnlessReducedMotion } from "@/lib/motion";

export type RemovedLine = ResolvedCartLine & { removalId: number };

const COLLAPSE_DURATION_MS = 240;
/** Fração da animação em que a linha já sumiu e começa a fechar a altura. */
const COLLAPSE_FADE_OFFSET = 0.4;

/** Linha some deslizando para o lado e depois fecha a altura, levando junto a
 * margem que a separa da próxima. Devolve `null` quando não anima. */
function collapseRow(row: HTMLElement): Animation | null {
  const height = `${row.getBoundingClientRect().height}px`;
  const marginBottom = getComputedStyle(row).marginBottom;
  return animateUnlessReducedMotion(
    row,
    [
      { height, opacity: 1, transform: "translateX(0)", marginBottom },
      { height, opacity: 0, transform: "translateX(12px)", marginBottom, offset: COLLAPSE_FADE_OFFSET },
      { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", borderWidth: "0px", marginBottom: "0px" },
    ],
    { duration: COLLAPSE_DURATION_MS, easing: "ease-out", fill: "forwards" },
  );
}

/**
 * Remoção de linha do carrinho com "desfazer": a linha sai animada, o item é
 * tirado do carrinho e fica listado em `removed` até ser restaurado.
 *
 * `undoRegionRef` vai no contêiner dos botões de desfazer — é para o botão da
 * linha recém-removida que o foco vai quando ele estava dentro dela.
 */
export function useUndoableRemoval(): {
  removed: readonly RemovedLine[];
  removeLine: (line: ResolvedCartLine, row: HTMLElement) => Promise<void>;
  undoRemoval: (line: RemovedLine) => void;
  undoRegionRef: RefObject<HTMLDivElement | null>;
} {
  const { addItem, removeItem } = useCart();
  const [removed, setRemoved] = useState<RemovedLine[]>([]);
  const nextRemovalId = useRef(0);
  /** Remoções em andamento, por linha — o segundo clique na mesma linha é ignorado. */
  const pending = useRef(new Map<string, Animation | null>());
  const restored = useRef(new Set<number>());
  const undoRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const animations = pending.current;
    return () => {
      // Conclui a remoção já aceita mesmo saindo da página no meio da animação.
      animations.forEach((animation) => animation?.finish());
    };
  }, []);

  async function removeLine(line: ResolvedCartLine, row: HTMLElement) {
    const key = cartLineKey(line.type, line.slug);
    if (pending.current.has(key)) return;

    const hadFocus = row.contains(document.activeElement);
    row.inert = true;
    const animation = collapseRow(row);
    pending.current.set(key, animation);
    // Cancelamento da animação não pode descartar a remoção do usuário.
    await animation?.finished.catch(() => {});

    removeItem(line.type, line.slug);
    const removalId = nextRemovalId.current++;
    setRemoved((previous) => [...previous, { ...line, removalId }]);
    pending.current.delete(key);

    if (hadFocus) {
      requestAnimationFrame(() => {
        undoRegionRef.current
          ?.querySelector<HTMLButtonElement>(`[data-removal-id="${removalId}"]`)
          ?.focus({ preventScroll: true });
      });
    }
  }

  function undoRemoval(line: RemovedLine) {
    if (restored.current.has(line.removalId)) return;
    restored.current.add(line.removalId);
    // `addItem` soma por tipo + slug, inclusive com item adicionado em outra aba.
    if (!addItem(line.type, line.slug, line.quantity)) {
      // O navegador não gravou: o item não voltou, e o "desfazer" continua valendo.
      restored.current.delete(line.removalId);
      return;
    }
    setRemoved((previous) => previous.filter((item) => item.removalId !== line.removalId));
  }

  return { removed, removeLine, undoRemoval, undoRegionRef };
}
