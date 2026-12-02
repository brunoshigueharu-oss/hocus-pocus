import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }),
}));
vi.mock("./paper-tilt-effect", () => ({ PaperTiltEffect: () => null }));

import { buildCartCatalog } from "@/lib/cart/cart-catalog";
import { CartProvider } from "@/lib/cart/cart-context";
import { getBookBySlugOrThrow } from "@/lib/data/books";

import { UpsellCard } from "./upsell-card";

const CART_KEY = "hocus-pocus:cart";

let container: HTMLDivElement;
let root: Root;

async function mount(slug: string) {
  await act(() =>
    root.render(
      <CartProvider catalog={buildCartCatalog()}>
        <UpsellCard book={getBookBySlugOrThrow(slug)} />
      </CartProvider>,
    ),
  );
}

beforeEach(() => {
  Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  localStorage.clear();
});

describe("UpsellCard", () => {
  it("põe o extra no carrinho, levando o livro junto", async () => {
    await mount("os-contos-do-planta-1");

    await act(async () => container.querySelector("button")!.click());

    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([
      { type: "book", slug: "os-contos-do-planta-1", quantity: 1 },
      { type: "upsell", slug: "os-contos-do-planta-1", quantity: 1 },
    ]);
    expect(container.textContent).toContain("Assinatura + Sketch: Os Contos do Planta, Vol. 1 adicionado ao carrinho.");
  });

  it("mostra “Em breve”, sem botão, quando o extra ainda não pode ser comprado", async () => {
    await mount("um-bipede-entre-plantas");

    expect(container.querySelector("button")).toBeNull();
    expect(container.textContent).toContain("Em breve");
  });
});
