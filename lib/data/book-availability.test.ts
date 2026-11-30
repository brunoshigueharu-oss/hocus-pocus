import { describe, expect, it } from "vitest";

import { getPurchaseLabel, isPurchasable, resolveCartAvailability } from "./book-availability";

describe("resolveCartAvailability", () => {
  it("bloqueia título esgotado mesmo com wixProductId", () => {
    expect(resolveCartAvailability("prod-1", "esgotado")).toEqual({
      available: false,
      unavailableReason: "esgotado",
    });
  });

  it("bloqueia por falta de produto Wix quando o status permite compra", () => {
    expect(resolveCartAvailability(undefined, "disponivel")).toEqual({
      available: false,
      unavailableReason: "sem-produto-wix",
    });
  });

  it("libera só quando o status permite compra E existe wixProductId", () => {
    expect(resolveCartAvailability("prod-1", "pre-venda")).toEqual({
      available: true,
      wixProductId: "prod-1",
    });
  });

  it("prioriza o motivo 'esgotado' quando os dois bloqueios se aplicam", () => {
    expect(resolveCartAvailability(undefined, "esgotado")).toEqual({
      available: false,
      unavailableReason: "esgotado",
    });
  });

  it("sem status (combo) decide só pelo produto Wix", () => {
    expect(resolveCartAvailability("prod-1")).toEqual({ available: true, wixProductId: "prod-1" });
    expect(resolveCartAvailability(undefined)).toEqual({
      available: false,
      unavailableReason: "sem-produto-wix",
    });
  });
});

describe("isPurchasable / getPurchaseLabel", () => {
  it("só o esgotado bloqueia a compra", () => {
    expect(isPurchasable("disponivel")).toBe(true);
    expect(isPurchasable("pre-venda")).toBe(true);
    expect(isPurchasable("esgotado")).toBe(false);
  });

  it("pré-venda reserva, o resto compra", () => {
    expect(getPurchaseLabel("pre-venda")).toBe("Reservar");
    expect(getPurchaseLabel("disponivel")).toBe("Comprar");
  });
});
