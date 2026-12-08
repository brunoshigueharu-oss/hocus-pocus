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

function render(blocks: readonly StoryBlock[], preview?: number) {
  act(() => root.render(<StoryBlocks blocks={blocks} label="Trecho" preview={preview} />));
}

describe("StoryBlocks", () => {
  it("mostra a ênfase do parágrafo em negrito, sem os marcadores", () => {
    render(["Lança **19 maldições mortais** sobre seu filho."]);
    expect(container.querySelector("strong")!.textContent).toBe("19 maldições mortais");
    expect(container.textContent).toBe("Lança 19 maldições mortais sobre seu filho.");
  });

  it("monta a lista com um item por linha", () => {
    render([{ list: ["Fantasia heroica", "Quadrinhos autorais"] }]);
    expect([...container.querySelectorAll("ul > li")].map((item) => item.textContent)).toEqual([
      "Fantasia heroica",
      "Quadrinhos autorais",
    ]);
  });

  it("recolhe o que passa do preview, com o botão no fim do texto", () => {
    render(["Começo.", "Meio um.", "Fim."], 1);
    const hidden = container.querySelector("[inert]")!;
    expect(hidden.textContent).toBe("Meio um.Fim.");
    const button = container.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe("Leia mais: Trecho");
    expect(button.compareDocumentPosition(hidden) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it.each([undefined, 2, 9])("não põe botão quando não há o que esconder (preview %s)", (preview) => {
    render(["Começo.", "Fim."], preview);
    expect(container.textContent).toBe("Começo.Fim.");
    expect(container.querySelector("button")).toBeNull();
  });
});
