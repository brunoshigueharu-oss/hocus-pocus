"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";

// Este módulo é client e não importa `lib/data`: o catálogo chega por prop
// (ver `lib/cart/cart-catalog.ts`).
import {
  addToCartLines,
  isSameLine,
  parseCartLines,
  resolveCartLines,
  restoreToCartLines,
  type CartCatalog,
  type CartItemType,
  type CartLine,
  type ResolvedCartLine,
} from "./cart-line";

type CartContextValue = {
  resolvedLines: readonly ResolvedCartLine[];
  itemCount: number;
  subtotalCents: number;
  /** Algum item não pode seguir para o checkout (esgotado ou sem produto
   * Wix) — o pedido só anda depois de removê-lo. */
  hasUnavailableLine: boolean;
  /** `false` quando o navegador não deixou gravar (dados do site bloqueados
   * ou sem espaço): o item não entrou no carrinho. */
  addItem: (type: CartItemType, slug: string, quantity?: number) => boolean;
  /** Devolve ao carrinho um item removido ("desfazer"), sem trazer mais nada
   * junto. `false` quando o navegador não deixou gravar. */
  restoreItem: (type: CartItemType, slug: string, quantity: number) => boolean;
  removeItem: (type: CartItemType, slug: string) => void;
  setQuantity: (type: CartItemType, slug: string, quantity: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "hocus-pocus:cart";
const EMPTY_LINES: readonly CartLine[] = [];
const CART_EVENT = "hocus-pocus:cart-change";
const cartEmitter = typeof window !== "undefined" ? new EventTarget() : null;

function parseLines(raw: string | null): CartLine[] {
  try {
    return raw ? parseCartLines(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

/**
 * O carrinho como está gravado. Navegador que bloqueia os dados do site lança
 * só de tocar em `localStorage`: vale como carrinho vazio. O `CartProvider`
 * fica no layout raiz, e sem isso o erro derrubaria todas as páginas.
 */
function readRawLines(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function readLines(): CartLine[] {
  return parseLines(readRawLines());
}

/** Grava o carrinho e avisa quem o lê. `false` quando o navegador recusa
 * (storage bloqueado ou cheio): nada foi gravado, então nada mudou. */
function writeLines(lines: CartLine[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    return false;
  }
  cartEmitter?.dispatchEvent(new Event(CART_EVENT));
  return true;
}

/**
 * Tira do carrinho só o que foi comprado: desconta as quantidades de
 * `purchased` e mantém o resto — itens (ou unidades a mais) colocados depois
 * de o checkout começar, nesta ou em outra aba, não fazem parte do pedido.
 * Função de módulo, e não do contexto, porque quem a chama é a conciliação do
 * checkout (`pending-checkout.ts`), fora da árvore de render.
 */
export function removePurchasedLines(purchased: readonly CartLine[]) {
  writeLines(
    readLines().flatMap((line) => {
      const bought = purchased.find((candidate) => isSameLine(candidate, line.type, line.slug));
      const quantity = line.quantity - (bought?.quantity ?? 0);
      return quantity > 0 ? [{ ...line, quantity }] : [];
    }),
  );
}

// As mutações são funções de módulo: escrevem direto no localStorage, que é
// a fonte de verdade — nenhuma depende de estado do React. Cada uma lê,
// altera e grava de forma síncrona, então não há estado intermediário.

/** Soma `quantity` ao item — as regras estão em `addToCartLines`. */
function addItem(type: CartItemType, slug: string, quantity = 1): boolean {
  return writeLines(addToCartLines(readLines(), type, slug, quantity));
}

/** Devolve um item removido — as regras estão em `restoreToCartLines`. */
function restoreItem(type: CartItemType, slug: string, quantity: number): boolean {
  return writeLines(restoreToCartLines(readLines(), type, slug, quantity));
}

function removeItem(type: CartItemType, slug: string) {
  writeLines(readLines().filter((line) => !isSameLine(line, type, slug)));
}

function setQuantity(type: CartItemType, slug: string, quantity: number) {
  if (quantity <= 0) {
    removeItem(type, slug);
    return;
  }
  writeLines(
    readLines().map((line) => (isSameLine(line, type, slug) ? { ...line, quantity } : line)),
  );
}

// `useSyncExternalStore` exige que `getSnapshot` devolva a MESMA referência
// enquanto os dados não mudarem (senão causa loop de render) — cacheia o
// array parseado e só reparseia quando a string crua do localStorage muda.
let cachedRaw: string | null = null;
let cachedLines: readonly CartLine[] = EMPTY_LINES;

function getSnapshot(): readonly CartLine[] {
  const raw = readRawLines();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedLines = parseLines(raw);
  }
  return cachedLines;
}

function getServerSnapshot(): readonly CartLine[] {
  return EMPTY_LINES;
}

function subscribe(callback: () => void) {
  // Evento customizado cobre mudanças feitas nesta mesma aba (addItem etc.);
  // o evento nativo "storage" só dispara em OUTRAS abas do mesmo domínio.
  cartEmitter?.addEventListener(CART_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    cartEmitter?.removeEventListener(CART_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Carrinho 100% client-side (localStorage) — só vira `orders` no checkout.
 * Preço/título são resolvidos ao vivo contra `catalog` (derivado do catálogo
 * estático no servidor — ver `buildCartCatalog`), nunca persistidos aqui,
 * para nunca divergir do preço real do produto (`resolveCartLines`).
 *
 * `useSyncExternalStore` em vez de `useState` + `useEffect`: localStorage é
 * uma fonte de estado externa ao React — sincronizar via esse hook evita
 * setState síncrono dentro de efeito (cascading render) e mantém uma única
 * fonte de verdade entre as mutações e a leitura.
 */
export function CartProvider({
  catalog,
  children,
}: {
  catalog: CartCatalog;
  children: React.ReactNode;
}) {
  const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const value = useMemo<CartContextValue>(() => {
    const resolvedLines = resolveCartLines(lines, catalog);
    return {
      resolvedLines,
      itemCount: resolvedLines.reduce((sum, line) => sum + line.quantity, 0),
      subtotalCents: resolvedLines.reduce(
        (sum, line) => sum + line.unitPriceCents * line.quantity,
        0,
      ),
      hasUnavailableLine: resolvedLines.some((line) => !line.available),
      addItem,
      restoreItem,
      removeItem,
      setQuantity,
    };
  }, [lines, catalog]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart deve ser usado dentro de um CartProvider");
  }
  return context;
}
