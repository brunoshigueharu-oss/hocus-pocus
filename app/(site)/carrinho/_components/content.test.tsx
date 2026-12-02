import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { CarrinhoContent as Page } from "./content";
import { buildCartCatalog } from "@/lib/cart/cart-catalog";
import { CartProvider } from "@/lib/cart/cart-context";
import { COMBOS } from "@/lib/data/combos";
import { BOOKS_BY_SLUG } from "@/lib/data/books";
const key = "hocus-pocus:cart";
let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const slugs = [...BOOKS_BY_SLUG.keys()].slice(0, 2);
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  container = document.createElement("div"); document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => { await act(() => root.unmount()); container.remove(); localStorage.clear(); });
async function mount(lines: unknown[]) {
  localStorage.setItem(key, JSON.stringify(lines));
  await act(() => root.render(<CartProvider catalog={buildCartCatalog()}><Page /></CartProvider>));
}
async function click(label: string) {
  const button = container.querySelector<HTMLButtonElement>(`button[aria-label^="${label}"]`)!;
  expect(button).toBeTruthy();
  await act(() => button.click());
}
describe("cart undo", () => {
  it("keeps undo in empty state and restores original quantity only once", async () => {
    const line = { type: "book", slug: slugs[0], quantity: 3 };
    await mount([line]);
    await click("Remover");
    expect(container.textContent).toContain("Seu carrinho está vazio");
    const undo = container.querySelector<HTMLButtonElement>('button[aria-label^="Desfazer"]')!;
    await act(() => { undo.click(); undo.click(); });
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([line]);
  });
  it("undoes consecutive removals independently", async () => {
    const lines = slugs.map((slug, i) => ({ type: "book", slug, quantity: i + 2 }));
    await mount(lines);
    await click("Remover"); await click("Remover");
    expect(container.querySelectorAll('button[aria-label^="Desfazer"]')).toHaveLength(2);
    await click("Desfazer"); await click("Desfazer");
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual(lines);
  });
  it("merges into an existing same identity without duplicating a line", async () => {
    const line = { type: "book", slug: slugs[0], quantity: 3 };
    await mount([line]); await click("Remover");
    localStorage.setItem(key, JSON.stringify([{ ...line, quantity: 2 }]));
    await act(() => window.dispatchEvent(new Event("storage")));
    await click("Desfazer");
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([{ ...line, quantity: 5 }]);
  });
});

it("restores a combo with its original identity", async () => {
  const line = { type: "combo", slug: COMBOS[0].slug, quantity: 2 };
  await mount([line]);
  await click("Remover");
  await click("Desfazer");
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([line]);
});

it("finishes the exit when reduced motion is enabled mid-animation", async () => {
  let resolve!: () => void;
  const finished = new Promise<void>((done) => { resolve = done; });
  const finish = vi.fn(resolve);
  const media = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = vi.fn().mockReturnValue(media);
  const line = { type: "book", slug: slugs[0], quantity: 2 };
  await mount([line]);
  const row = container.querySelector("li")!;
  const animate = vi.fn().mockReturnValue({ finished, finish });
  row.animate = animate;
  await click("Remover");
  expect(animate).toHaveBeenCalledOnce();
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([line]);
  await act(() => {
    media.matches = true;
    media.dispatchEvent(new Event("change"));
  });
  expect(finish).toHaveBeenCalledOnce();
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([]);
  await click("Desfazer");
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([line]);
});

describe("quantity editing", () => {
  // React escuta o setter nativo: atribuir `.value` direto não dispara onChange.
  const setNativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  async function type(input: HTMLInputElement, text: string) {
    await act(() => {
      setNativeValue.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  async function blur(input: HTMLInputElement) {
    await act(() => {
      input.focus();
      input.blur();
    });
  }
  const inputs = () => [...container.querySelectorAll<HTMLInputElement>('input[aria-label^="Quantidade de"]')];
  const stored = () => JSON.parse(localStorage.getItem(key)!);

  it("lets the field be emptied and retyped", async () => {
    const line = { type: "book", slug: slugs[0], quantity: 1 };
    await mount([line]);
    const [input] = inputs();
    await type(input, "");
    expect(input.value).toBe("");
    expect(stored()).toEqual([line]);
    await type(input, "2");
    await blur(input);
    expect(input.value).toBe("2");
    expect(stored()).toEqual([{ ...line, quantity: 2 }]);
  });

  it("ignores empty, decimal and negative drafts and restores the last valid value", async () => {
    const line = { type: "book", slug: slugs[0], quantity: 3 };
    await mount([line]);
    const [input] = inputs();
    const subtotal = container.textContent;
    for (const draft of ["", "1.5", "-2", "0", "99999999999999999999999"]) {
      await type(input, draft);
      expect(stored()).toEqual([line]);
      await blur(input);
      expect(input.value).toBe("3");
    }
    expect(container.textContent).toBe(subtotal);
  });

  it("stops at the per-line maximum while a long number is typed digit by digit", async () => {
    const line = { type: "book", slug: slugs[0], quantity: 1 };
    await mount([line]);
    const [input] = inputs();
    // O campo grava a cada tecla: "9", "99", "999" valem; o quarto dígito não.
    for (const draft of ["9", "99", "999", "9999", "99999999999999999999"]) await type(input, draft);
    expect(stored()).toEqual([{ ...line, quantity: 999 }]);
    await blur(input);
    expect(input.value).toBe("999");
  });

  it("keeps drafts of two lines independent", async () => {
    const lines = slugs.map((slug) => ({ type: "book", slug, quantity: 1 }));
    await mount(lines);
    const [first, second] = inputs();
    await type(first, "");
    await type(second, "4");
    expect(first.value).toBe("");
    expect(stored()).toEqual([lines[0], { ...lines[1], quantity: 4 }]);
  });

  it("names the field after the product", async () => {
    await mount([{ type: "book", slug: slugs[0], quantity: 1 }]);
    expect(inputs()[0].getAttribute("aria-label")).toBe(`Quantidade de ${BOOKS_BY_SLUG.get(slugs[0])!.title}`);
  });
});
