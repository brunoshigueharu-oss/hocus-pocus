import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }),
}));
vi.mock("@/components/gallery/gallery-lightbox", () => ({
  GalleryLightbox: ({ initialIndex }: { initialIndex: number }) => <p>lightbox {initialIndex}</p>,
}));

import { BookGallery } from "./book-gallery";

const IMAGES = [
  { src: "/um.jpg", alt: "Primeira foto" },
  { src: "/dois.jpg", alt: "Segunda foto" },
];

let container: HTMLDivElement;
let root: Root;

const track = () => container.querySelector("ul")!;
const thumbnail = (index: number) => container.querySelectorAll<HTMLButtonElement>("li button")[index];

/** Arrasta a tira com o mouse por `distance` pixels e solta. */
async function dragWithMouse(distance: number) {
  await act(async () => {
    track().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: 100 }));
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: 100 - distance, buttons: 1 }));
    window.dispatchEvent(new PointerEvent("pointerup", { clientX: 100 - distance }));
  });
}

/** `detail` 1 é clique de ponteiro; 0 é ativação por teclado. */
async function click(index: number, detail: number) {
  await act(async () => {
    thumbnail(index).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }));
  });
}

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(() => root.render(<BookGallery images={IMAGES} bookTitle="Livro" />));
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

describe("BookGallery", () => {
  it("abre a foto num clique simples", async () => {
    await click(1, 1);

    expect(container.textContent).toContain("lightbox 1");
  });

  it("não abre a foto no clique que encerra um arrasto", async () => {
    await dragWithMouse(60);
    await click(0, 1);

    expect(container.textContent).not.toContain("lightbox");
  });

  it("não arrasta com o botão direito, nem depois de o botão ser solto fora da página", async () => {
    await act(async () => {
      track().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", button: 2, clientX: 100 }));
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 40, buttons: 2 }));
    });
    expect(track().scrollLeft).toBe(0);

    await act(async () => {
      track().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: 100 }));
      // O `pointerup` se perdeu: o próximo movimento chega sem botão apertado.
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 40, buttons: 0 }));
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: 10, buttons: 0 }));
    });
    expect(track().scrollLeft).toBe(0);
    await click(0, 1);
    expect(container.textContent).toContain("lightbox 0");
  });

  it("abre pelo teclado mesmo depois de um arrasto com o mouse", async () => {
    await dragWithMouse(60);
    await click(0, 0);

    expect(container.textContent).toContain("lightbox 0");
  });

  it("abre no toque mesmo depois de um arrasto com o mouse", async () => {
    await dragWithMouse(60);
    await act(async () => {
      track().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", clientX: 10 }));
    });
    await click(1, 1);

    expect(container.textContent).toContain("lightbox 1");
  });
});
