import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CartProvider } from "@/lib/cart/cart-context";
import type { CartCatalog } from "@/lib/cart/cart-line";

import { AddToCartButton } from "./add-to-cart-button";

const catalog: CartCatalog = {
  "book:a": { title: "Livro A", unitPriceCents: 1000, available: true, wixProductId: "wix-a" },
};

let container: HTMLDivElement;
let root: Root;

const button = () => container.querySelector("button")!;
/** O rótulo que está à mostra: o outro fica invisível, só guardando o lugar. */
const visibleLabel = () => button().querySelector('span[aria-hidden="false"]')!.textContent;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(() =>
    root.render(
      <CartProvider catalog={catalog}>
        <AddToCartButton type="book" slug="a" label="Comprar" addedLabel="Adicionado!" />
      </CartProvider>,
    ),
  );
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("AddToCartButton", () => {
  it("confirma o item que entrou no carrinho e leva a ele", async () => {
    expect(visibleLabel()).toBe("Comprar");

    await act(async () => button().click());

    expect(visibleLabel()).toBe("Adicionado!");
    expect(container.querySelector('[role="status"]')!.textContent).toContain("Livro A adicionado ao carrinho.");
    expect(container.querySelector('a[href="/carrinho"]')).not.toBeNull();
  });

  it("não confirma, e explica, quando o navegador não deixa guardar o carrinho", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    });

    await act(async () => button().click());

    expect(visibleLabel()).toBe("Comprar");
    expect(container.querySelector('[role="status"]')!.textContent).toContain("não deixou guardar o carrinho");
    expect(container.querySelector('a[href="/carrinho"]')).toBeNull();
  });

  it("tira o “Adicionado!” da tela se o clique seguinte não puder ser guardado", async () => {
    await act(async () => button().click());
    expect(visibleLabel()).toBe("Adicionado!");

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    });
    await act(async () => button().click());

    expect(visibleLabel()).toBe("Comprar");
    expect(container.querySelector('[role="status"]')!.textContent).toContain("não deixou guardar o carrinho");
  });
});
