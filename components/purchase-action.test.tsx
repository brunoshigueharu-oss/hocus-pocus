import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CartProvider } from "@/lib/cart/cart-context";
import { cartLineKey, type CartCatalog } from "@/lib/cart/cart-line";
import type { CartAvailability } from "@/lib/data/book-availability";

import { PurchaseAction } from "./purchase-action";

const CART_KEY = "hocus-pocus:cart";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function render(availability: CartAvailability) {
  const catalog: CartCatalog = {
    [cartLineKey("combo", "necroplanta")]: {
      title: "Necroplanta + Assinatura + Sketch",
      unitPriceCents: 4999,
      ...availability,
    },
  };
  act(() =>
    root.render(
      <CartProvider catalog={catalog}>
        <PurchaseAction
          type="combo"
          slug="necroplanta"
          label="Adicionar ao pedido"
          availability={availability}
        />
      </CartProvider>,
    ),
  );
}

describe("PurchaseAction", () => {
  it.each([
    ["sem-produto-wix", "Em breve"],
    ["esgotado", "Tiragem esgotada"],
  ] as const)("troca o botão pelo aviso quando o motivo é %s", (unavailableReason, text) => {
    render({ available: false, unavailableReason });
    expect(container.textContent).toBe(text);
    expect(container.querySelector("button, a")).toBeNull();
  });

  it("põe o item no carrinho quando ele tem produto na Wix", () => {
    render({ available: true, wixProductId: "prod-1" });
    act(() => container.querySelector("button")!.click());
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([
      { type: "combo", slug: "necroplanta", quantity: 1 },
    ]);
    expect(container.textContent).toContain("Necroplanta + Assinatura + Sketch adicionado ao carrinho.");
  });
});
