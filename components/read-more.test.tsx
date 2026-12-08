import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReadMore } from "./read-more";

let container: HTMLDivElement;
let root: Root;
let contentTop: number;

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  contentTop = 100;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ top: contentTop }) as DOMRect,
  );
  vi.spyOn(window, "requestAnimationFrame").mockImplementation(() => 1);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <ReadMore label="Enrique Alcatena">
        <p>O resto da biografia.</p>
      </ReadMore>,
    ),
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const button = () => container.querySelector("button")!;
const content = () => document.getElementById(button().getAttribute("aria-controls")!)!;
const click = () => act(() => button().click());

describe("ReadMore", () => {
  it("começa recolhido, com o texto no HTML mas fora da leitura", () => {
    expect(content().textContent).toBe("O resto da biografia.");
    expect(content().hasAttribute("inert")).toBe(true);
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect(button().getAttribute("aria-label")).toBe("Leia mais: Enrique Alcatena");
  });

  it("abre e fecha, trocando o rótulo", () => {
    click();
    expect(content().hasAttribute("inert")).toBe(false);
    expect(button().getAttribute("aria-label")).toBe("Leia menos: Enrique Alcatena");
    click();
    expect(content().hasAttribute("inert")).toBe(true);
    expect(button().textContent).toBe("Leia mais");
  });

  it("ao recolher com o começo fora da tela, segura o botão no lugar", () => {
    click();
    contentTop = -400;
    click();
    expect(window.requestAnimationFrame).toHaveBeenCalledOnce();
  });

  it("ao recolher com o trecho à vista, não mexe no scroll", () => {
    click();
    click();
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });
});
