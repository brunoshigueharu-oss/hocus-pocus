import React, { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const embla = vi.hoisted(() => ({ scrollNext: vi.fn() }));

// O embla de verdade não mede nada no jsdom: o que interessa aqui é quando o
// carousel pede o próximo slide.
vi.mock("@/components/ui/carousel", () => ({
  Carousel: ({
    setApi,
    opts,
    children,
    ...props
  }: React.ComponentProps<"div"> & { setApi: (api: unknown) => void; opts: unknown }) => {
    void opts;
    useEffect(() => setApi(embla), [setApi]);
    return (
      <div data-testid="carousel" {...props}>
        {children}
      </div>
    );
  },
  CarouselContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CarouselItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CarouselPrevious: () => <button>anterior</button>,
  CarouselNext: () => <button>próximo</button>,
}));
vi.mock("@/components/snap-carousel", () => ({ useCarouselSelectedIndex: () => 0 }));

import { CombosCarousel } from "./combos-carousel";

const STATIC_SLIDE_MS = 5000;

let container: HTMLDivElement;
let root: Root;

const carousel = () => container.querySelector<HTMLDivElement>('[data-testid="carousel"]')!;

async function mount(slideCount: number) {
  const slides = Array.from({ length: slideCount }, (_, index) => ({
    key: `combo-${index}`,
    content: <button>Comprar combo {index}</button>,
  }));
  await act(() => root.render(<CombosCarousel slides={slides} />));
}

async function wait(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

/** React ouve `mouseover`/`mouseout` para montar o `mouseenter`/`mouseleave`. */
async function hover(isEntering: boolean) {
  await act(async () => {
    carousel().dispatchEvent(
      new MouseEvent(isEntering ? "mouseover" : "mouseout", { bubbles: true, relatedTarget: document.body }),
    );
  });
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  embla.scrollNext.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe("CombosCarousel", () => {
  it("passa para o próximo combo depois do tempo de um slide parado", async () => {
    await mount(2);

    await wait(STATIC_SLIDE_MS - 1);
    expect(embla.scrollNext).not.toHaveBeenCalled();
    await wait(1);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });

  it("não avança sozinho com um combo só", async () => {
    await mount(1);

    await wait(STATIC_SLIDE_MS * 2);
    expect(embla.scrollNext).not.toHaveBeenCalled();
  });

  it("espera enquanto o ponteiro está sobre o carousel", async () => {
    await mount(2);

    await hover(true);
    await wait(STATIC_SLIDE_MS * 2);
    expect(embla.scrollNext).not.toHaveBeenCalled();

    await hover(false);
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });

  it("espera enquanto o foco do teclado está num botão do combo", async () => {
    await mount(2);
    const buyButton = container.querySelector("button")!;

    await act(async () => buyButton.focus());
    await wait(STATIC_SLIDE_MS * 2);
    expect(embla.scrollNext).not.toHaveBeenCalled();

    await act(async () => buyButton.blur());
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });
});
