import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StoryBlock } from "@/lib/data/schemas";

import { StoryBlocks } from "./story-blocks";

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

function render(blocks: readonly StoryBlock[]) {
  act(() => root.render(<StoryBlocks blocks={blocks} />));
}

describe("StoryBlocks", () => {
  it("mostra a ênfase do parágrafo em negrito, sem os marcadores", () => {
    render(["Lança **19 maldições mortais** sobre seu filho."]);
    expect(container.querySelector("strong")!.textContent).toBe("19 maldições mortais");
    expect(container.textContent).toBe("Lança 19 maldições mortais sobre seu filho.");
  });

  it("separa as linhas da frase em destaque", () => {
    render([{ highlight: "Abra o livro.\nAtravesse o portal." }]);
    const lines = [...container.querySelectorAll("p > span")].map((line) => line.textContent);
    expect(lines).toEqual(["Abra o livro.", "Atravesse o portal."]);
  });

  it("monta a lista com um item por linha", () => {
    render([{ list: ["Fantasia heroica", "Quadrinhos autorais"] }]);
    expect([...container.querySelectorAll("ul > li")].map((item) => item.textContent)).toEqual([
      "Fantasia heroica",
      "Quadrinhos autorais",
    ]);
  });
});
