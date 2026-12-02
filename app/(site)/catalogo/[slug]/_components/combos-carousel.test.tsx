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

const buy = vi.fn();

async function mount(slideCount: number) {
  const slides = Array.from({ length: slideCount }, (_, index) => ({
    key: `combo-${index}`,
    content: <button onClick={() => buy(index)}>Comprar combo {index}</button>,
  }));
  await act(() => root.render(<CombosCarousel slides={slides} />));
}

async function wait(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

/** React monta o `pointerenter`/`pointerleave` a partir de `pointerover`/`pointerout`. */
async function hover(isEntering: boolean, pointerType = "mouse") {
  await act(async () => {
    carousel().dispatchEvent(
      new PointerEvent(isEntering ? "pointerover" : "pointerout", {
        bubbles: true,
        pointerType,
        relatedTarget: document.body,
      }),
    );
  });
}

/** O jsdom não implementa `:focus-visible`: num navegador, só o foco vindo do
 * teclado casa com ele. */
function stubFocusVisible(isKeyboardFocus: boolean) {
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    return selector === ":focus-visible" ? isKeyboardFocus : matches.call(this, selector);
  });
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
  embla.scrollNext.mockClear();
  buy.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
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

  it("espera enquanto o mouse está sobre o carousel", async () => {
    await mount(2);

    await hover(true);
    await wait(STATIC_SLIDE_MS * 2);
    expect(embla.scrollNext).not.toHaveBeenCalled();

    await hover(false);
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });

  it("não fica parado por causa de um toque", async () => {
    await mount(2);

    await hover(true, "touch");
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });

  it("espera enquanto o foco do teclado está num botão do combo", async () => {
    stubFocusVisible(true);
    await mount(2);
    const buyButton = container.querySelector("button")!;

    await act(async () => buyButton.focus());
    await wait(STATIC_SLIDE_MS * 2);
    expect(embla.scrollNext).not.toHaveBeenCalled();

    await act(async () => buyButton.blur());
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });

  it("ignora o toque que chega logo depois de o combo trocar sozinho", async () => {
    await mount(2);
    const buyButton = container.querySelector("button")!;

    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();

    // O dedo já estava a caminho do combo que saiu.
    await wait(200);
    await act(async () => buyButton.click());
    expect(buy).not.toHaveBeenCalled();

    // Com o combo novo no lugar, o toque vale.
    await wait(400);
    await act(async () => buyButton.click());
    expect(buy).toHaveBeenCalledOnce();
  });

  it("aceita o clique feito antes de qualquer troca automática", async () => {
    await mount(2);

    await act(async () => container.querySelector("button")!.click());
    expect(buy).toHaveBeenCalledOnce();
  });

  it("volta a avançar depois de um clique, mesmo com o foco deixado no botão", async () => {
    stubFocusVisible(false);
    await mount(2);
    const buyButton = container.querySelector("button")!;

    await hover(true);
    await act(async () => buyButton.focus());
    await hover(false);
    await wait(STATIC_SLIDE_MS);
    expect(embla.scrollNext).toHaveBeenCalledOnce();
  });
});
