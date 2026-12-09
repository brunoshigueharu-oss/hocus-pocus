import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CartProvider, useCart } from "./cart-context";
import type { CartCatalog } from "./cart-line";

const CART_KEY = "hocus-pocus:cart";

const catalog: CartCatalog = {
  "book:a": { title: "Livro A", unitPriceCents: 1000, available: true, wixProductId: "wix-a" },
};

let container: HTMLDivElement;
let root: Root;

function Probe() {
  const { itemCount, addItem, restoreItem, setQuantity, removeItem } = useCart();
  return (
    <>
      <output>{itemCount}</output>
      <button onClick={() => addItem("book", "a", 2)}>add two</button>
      <button onClick={() => addItem("book", "a")}>add one</button>
      <button onClick={() => setQuantity("book", "a", 4)}>set four</button>
      <button onClick={() => removeItem("book", "a")}>remove</button>
      <button onClick={() => restoreItem("upsell", "a", 1)}>restore upsell</button>
    </>
  );
}

const count = () => container.querySelector("output")!.textContent;

async function click(label: string) {
  const button = [...container.querySelectorAll("button")].find((candidate) => candidate.textContent === label)!;
  await act(() => button.click());
}

async function mount() {
  await act(() =>
    root.render(
      <CartProvider catalog={catalog}>
        <Probe />
      </CartProvider>,
    ),
  );
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("CartProvider", () => {
  it("soma as unidades ao adicionar o mesmo item de novo", async () => {
    await mount();

    await click("add two");
    await click("add one");

    expect(count()).toBe("3");
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([{ type: "book", slug: "a", quantity: 3 }]);
  });

  it("devolve um extra removido sem trazer o livro junto", async () => {
    await mount();

    await click("restore upsell");

    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([{ type: "upsell", slug: "a", quantity: 1 }]);
  });

  it("abre vazio, sem lançar, quando o navegador bloqueia o storage", async () => {
    const blocked = () => {
      throw new DOMException("Access is denied for this document.", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

    await mount();
    expect(count()).toBe("0");

    // O clique em "comprar" não vira erro na página, e nada entra no carrinho.
    await click("add one");
    expect(Storage.prototype.setItem).toHaveBeenCalled();
    expect(count()).toBe("0");
    await click("set four");
    expect(count()).toBe("0");
  });
});
