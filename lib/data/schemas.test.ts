import { describe, expect, it } from "vitest";

import { bookSchema, campaignSchema } from "./schemas";

describe("texto com ênfase", () => {
  it("aceita ênfase fechada na sinopse", () => {
    expect(bookSchema.shape.synopsis.safeParse("Lança **19 maldições** sobre ele.").success).toBe(true);
  });

  it("recusa ênfase aberta e não fechada, na sinopse e nos textos da campanha", () => {
    expect(bookSchema.shape.synopsis.safeParse("Lança **19 maldições sobre ele.").success).toBe(false);
    expect(
      campaignSchema.shape.world.safeParse({ heading: "Título", body: ["Um **trecho"] }).success,
    ).toBe(false);
  });

  it("recusa bloco de texto com campo digitado errado", () => {
    expect(
      campaignSchema.shape.world.safeParse({ heading: "Título", body: [{ higlight: "Frase" }] }).success,
    ).toBe(false);
  });
});
