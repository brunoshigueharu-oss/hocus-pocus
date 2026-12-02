import { resolveCartAvailability } from "@/lib/data/book-availability";
import { BOOKS } from "@/lib/data/books";
import { COMBOS } from "@/lib/data/combos";

import { cartLineKey, type CartCatalog } from "./cart-line";

/**
 * O que o carrinho precisa saber de cada item vendável — título, preço e se
 * pode seguir para o checkout. Montado no servidor (`app/layout.tsx`) e
 * entregue ao `CartProvider` por prop: o carrinho é client-only, e importar
 * `lib/data` de lá levaria o catálogo inteiro (sinopses, galerias, Zod) para
 * o bundle do navegador só para ler esses campos.
 */
export function buildCartCatalog(): CartCatalog {
  return Object.fromEntries([
    ...BOOKS.map((book) => [
      cartLineKey("book", book.slug),
      {
        title: book.title,
        unitPriceCents: book.price.amount,
        ...resolveCartAvailability(book.wixProductId, book.status),
      },
    ]),
    // O extra de cada livro que o oferece. Segue o status do livro: título
    // esgotado não vende autógrafo.
    ...BOOKS.flatMap((book) =>
      book.upsell
        ? [
            [
              cartLineKey("upsell", book.slug),
              {
                title: `Assinatura + Sketch: ${book.title}`,
                unitPriceCents: book.upsell.price.amount,
                ...resolveCartAvailability(book.upsell.wixProductId, book.status),
              },
            ],
          ]
        : [],
    ),
    ...COMBOS.map((combo) => [
      cartLineKey("combo", combo.slug),
      {
        title: combo.title,
        unitPriceCents: combo.price.amount,
        ...resolveCartAvailability(combo.wixProductId),
      },
    ]),
  ]);
}
