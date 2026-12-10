import { describe, expect, it } from "vitest";

import {
  bookSchema,
  campaignSchema,
  homeBannerInputSchema,
  isOriginalPriceAbovePrice,
} from "./schemas";

describe("tempo de um banner da Home na tela", () => {
  const banner = { kind: "link", href: "/campanhas", label: "campanhas", videoSrc: "/videos/home/x.mp4" };

  it("aceita banner sem tempo próprio e com tempo em milissegundos", () => {
    expect(homeBannerInputSchema.safeParse(banner).success).toBe(true);
    expect(homeBannerInputSchema.safeParse({ ...banner, autoplayDelayMs: 10_000 }).success).toBe(true);
  });

  it("recusa tempo escrito em segundos, que faria o carrossel disparar", () => {
    expect(homeBannerInputSchema.safeParse({ ...banner, autoplayDelayMs: 10 }).success).toBe(false);
  });
});

describe("preço \"de\"", () => {
  const price = { amount: 12990, currency: "BRL" as const };

  it("aceita item sem preço \"de\" e item com ele acima do preço", () => {
    expect(isOriginalPriceAbovePrice({ price })).toBe(true);
    expect(
      isOriginalPriceAbovePrice({ price, originalPrice: { amount: 16090, currency: "BRL" } }),
    ).toBe(true);
  });

  it("recusa preço \"de\" igual ou abaixo do preço, que anunciaria um desconto falso", () => {
    expect(isOriginalPriceAbovePrice({ price, originalPrice: price })).toBe(false);
    expect(
      isOriginalPriceAbovePrice({ price, originalPrice: { amount: 9990, currency: "BRL" } }),
    ).toBe(false);
  });
});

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
      campaignSchema.shape.world.safeParse({ heading: "Título", body: [{ lista: ["Item"] }] }).success,
    ).toBe(false);
  });
});
