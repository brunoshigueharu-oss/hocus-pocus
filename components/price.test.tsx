import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Price } from "./price";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

/** O Intl separa "R$" do valor com espaço não separável. */
function textOf(element: Element | null): string {
  return (element?.textContent ?? "").replace(/\s/g, " ");
}

describe("Price", () => {
  it("sem preço \"de\", mostra só o preço, sem risco", () => {
    act(() => root.render(<Price amount={12990} />));

    expect(container.querySelector("s")).toBeNull();
    expect(textOf(container)).toBe("R$ 129,90");
  });

  it("em promoção, risca o preço \"de\" antes do preço e diz De/Por ao leitor de tela", () => {
    act(() => root.render(<Price amount={12990} originalAmount={16090} layout="stacked" />));

    expect(textOf(container.querySelector("s"))).toBe("De R$ 160,90");
    expect(textOf(container)).toBe("De R$ 160,90Por R$ 129,90");
  });
});
