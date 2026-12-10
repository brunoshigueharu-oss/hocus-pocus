// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `server-only` lança fora do servidor; o módulo testado é só de servidor.
vi.mock("server-only", () => ({}));

import { WixAdminNotConfiguredError } from "./admin-client";
import { getProductSalesTotal, sumProductSales } from "./campaign-sales";

const LUNAR = "86210da1-2e87-46ed-81fe-5e5d7a89a031";
const SOLAR = "ffc30d80-98ba-48f3-a646-bafd59954633";
const OTHER = "e80b58a4-d293-4446-9f8b-e87dc200c04e";
const CAMPAIGN_PRODUCTS = new Set([LUNAR, SOLAR]);

function line(productId: string, price: string, quantity = 1, refundQuantity?: number) {
  return {
    catalogReference: { catalogItemId: productId },
    quantity,
    refundQuantity,
    price: { amount: price },
  };
}

function order(paymentStatus: string, lineItems: unknown[], currency = "BRL") {
  return { paymentStatus, currency, lineItems };
}

describe("sumProductSales", () => {
  it("soma só os produtos da campanha, em centavos, sem o resto do pedido", () => {
    const orders = [
      order("PAID", [line(LUNAR, "169.90"), line(OTHER, "129.90")]),
      order("PAID", [line(SOLAR, "149.90", 2)]),
    ];
    expect(sumProductSales(orders, CAMPAIGN_PRODUCTS, "BRL")).toBe(16_990 + 2 * 14_990);
  });

  it("deixa de fora pedido não pago e pedido devolvido por inteiro", () => {
    const orders = [
      order("NOT_PAID", [line(LUNAR, "169.90")]),
      order("PENDING", [line(LUNAR, "169.90")]),
      order("FULLY_REFUNDED", [line(LUNAR, "169.90", 1, 1)]),
    ];
    expect(sumProductSales(orders, CAMPAIGN_PRODUCTS, "BRL")).toBe(0);
  });

  it("desconta as unidades devolvidas de um pedido devolvido em parte", () => {
    const orders = [order("PARTIALLY_REFUNDED", [line(LUNAR, "169.90", 3, 1)])];
    expect(sumProductSales(orders, CAMPAIGN_PRODUCTS, "BRL")).toBe(2 * 16_990);
  });

  it("ignora outra moeda e item fora do formato", () => {
    const orders = [
      order("PAID", [line(LUNAR, "169.90")], "USD"),
      order("PAID", [{ quantity: 1 }, line(LUNAR, "não é número")]),
    ];
    expect(sumProductSales(orders, CAMPAIGN_PRODUCTS, "BRL")).toBe(0);
  });
});

describe("getProductSalesTotal", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("WIX_ADMIN_API_KEY", "test-key");
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function jsonResponse(body: unknown) {
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  it("segue o cursor até a última página e soma todas", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          orders: [order("PAID", [line(LUNAR, "169.90")])],
          metadata: { hasNext: true, cursors: { next: "page-2" } },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          orders: [order("PAID", [line(SOLAR, "159.90")])],
          metadata: { hasNext: false },
        }),
      );

    await expect(getProductSalesTotal([LUNAR, SOLAR], "BRL")).resolves.toBe(16_990 + 15_990);

    const secondBody: unknown = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body));
    expect(secondBody).toEqual({ search: { cursorPaging: { limit: 100, cursor: "page-2" } } });
  });

  it("sem nenhum pedido, vende zero", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}));
    await expect(getProductSalesTotal([LUNAR], "BRL")).resolves.toBe(0);
  });

  it("sem a chave de API, lança antes de chamar a Wix", async () => {
    vi.stubEnv("WIX_ADMIN_API_KEY", "");
    await expect(getProductSalesTotal([LUNAR], "BRL")).rejects.toBeInstanceOf(
      WixAdminNotConfiguredError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
