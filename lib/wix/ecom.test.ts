import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearSession, setSessionTokens, WixApiError } from "./client";
import { WIX_API_BASE, WIX_STORES_APP_ID } from "./config";
import {
  CheckoutItemsUnavailableError,
  createCheckoutCart,
  getPlacedOrder,
  redirectToCheckoutPayment,
  startWixCheckout,
  type WixAddress,
} from "./ecom";

/**
 * Mesmo padrão de client.test.ts: mocka `fetch` global e deixa o `wixApiRequest`
 * real rodar, em vez de mockar o módulo `./client` (`vi.mock` + `vi.fn()`
 * cruzando a fronteira do módulo mockado produz um unhandled rejection falso
 * nesta versão do Vitest quando o mock rejeita — confirmado por reprodução
 * mínima antes de escolher esta abordagem).
 */
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const CARTS_URL = `${WIX_API_BASE}/ecom/v2/carts`;
const REDIRECT_SESSION_URL = `${WIX_API_BASE}/_api/redirects-api/v1/redirect-session`;

const ADDRESS: WixAddress = {
  country: "BR",
  subdivision: "BR-PR",
  city: "Curitiba",
  postalCode: "80000000",
  streetAddress: { name: "Rua das Flores", number: "10" },
  addressLine2: "Centro",
};

const CALLBACKS = {
  thankYouPageUrl: "https://example.com/checkout/confirmacao",
  postFlowUrl: "https://example.com/checkout",
};

const LINES = [{ catalogItemId: "prod-1", quantity: 2 }];

// Corpos de erro da "Create Cart" como a Wix devolveu num teste real
// (10/12/2026), sem as mensagens longas.
function notInCatalogBody(catalogItemId: string) {
  return {
    message: "The requested catalog items were not found in the Catalog",
    details: {
      applicationError: {
        code: "ITEM_NOT_FOUND_IN_CATALOG",
        description: "The requested catalog items were not found in the Catalog",
        data: { invalidItems: [{ catalogReference: { catalogItemId, appId: WIX_STORES_APP_ID } }] },
      },
    },
  };
}

function insufficientInventoryBody(catalogItemId: string, requestedQuantity: number, availableQuantity: number) {
  return {
    message: "The requested quantity exceeds the available quantity for one or more line items",
    details: {
      applicationError: {
        code: "INSUFFICIENT_INVENTORY",
        description: "The requested quantity exceeds the available quantity for one or more line items",
        data: {
          invalidItems: [
            {
              id: { catalogReference: { catalogItemId, appId: WIX_STORES_APP_ID } },
              requestedQuantity,
              availableQuantity,
            },
          ],
        },
      },
    },
  };
}

describe("lib/wix/ecom", () => {
  beforeEach(() => {
    // Sessão de membro já válida — evita que wixApiRequest precise mintar token.
    setSessionTokens({ accessToken: "member-token", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  describe("createCheckoutCart", () => {
    it("cria um carrinho V2 avulso com os itens, o endereço e o appId da Wix Stores", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        expect(String(input)).toBe(CARTS_URL);
        expect(init?.method).toBe("POST");
        expect(JSON.parse(init?.body as string)).toEqual({
          cart: { source: { channelType: "WEB" }, deliveryInfo: { address: ADDRESS } },
          catalogItems: [
            { catalogReference: { appId: WIX_STORES_APP_ID, catalogItemId: "prod-1" }, quantity: 2 },
          ],
        });
        return jsonResponse({ cart: { id: "cart-1", lineItems: [] } });
      });
      vi.stubGlobal("fetch", fetchMock);

      await expect(createCheckoutCart(LINES, ADDRESS)).resolves.toBe("cart-1");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("lança sem chamar a API quando a lista está vazia", async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      await expect(createCheckoutCart([], ADDRESS)).rejects.toThrow();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("lança quando a resposta não traz o id do carrinho", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ cart: {} })));

      await expect(createCheckoutCart(LINES, ADDRESS)).rejects.toThrow();
    });

    it("transforma produto fora do catálogo em CheckoutItemsUnavailableError", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(notInCatalogBody("prod-1"), 400)));

      const error = await createCheckoutCart(LINES, ADDRESS).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(CheckoutItemsUnavailableError);
      expect(error).toMatchObject({ reason: "not-in-catalog", items: [{ catalogItemId: "prod-1" }] });
    });

    it("transforma estoque insuficiente em CheckoutItemsUnavailableError com o que resta", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(insufficientInventoryBody("prod-1", 251, 250), 428)));

      const error = await createCheckoutCart(LINES, ADDRESS).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(CheckoutItemsUnavailableError);
      expect(error).toMatchObject({
        reason: "insufficient-inventory",
        items: [{ catalogItemId: "prod-1", availableQuantity: 250 }],
      });
    });

    it.each([
      [2.7, 2],
      [-1, 0],
    ])("trata %s em estoque como %i", async (reported, expected) => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(insufficientInventoryBody("prod-1", 3, reported), 428)));

      await expect(createCheckoutCart(LINES, ADDRESS)).rejects.toMatchObject({
        items: [{ catalogItemId: "prod-1", availableQuantity: expected }],
      });
    });

    it("mantém a recusa por itens mesmo quando a Wix não diz quais são", async () => {
      const body = { details: { applicationError: { code: "INSUFFICIENT_INVENTORY", data: { invalidItems: "?" } } } };
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(body, 428)));

      const error = await createCheckoutCart(LINES, ADDRESS).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(CheckoutItemsUnavailableError);
      expect(error).toMatchObject({ reason: "insufficient-inventory", items: [] });
    });

    it.each([
      ["erro do servidor", 500, { message: "server error" }],
      ["outra recusa da Wix", 400, { details: { applicationError: { code: "INVALID_COUPON_CODE" } } }],
    ])("propaga %s como WixApiError", async (_label, status, body) => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(body, status)));

      await expect(createCheckoutCart(LINES, ADDRESS)).rejects.toBeInstanceOf(WixApiError);
    });
  });

  describe("redirectToCheckoutPayment", () => {
    it("manda o id do carrinho como checkoutId, com as URLs de volta", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        expect(String(input)).toBe(REDIRECT_SESSION_URL);
        expect(JSON.parse(init?.body as string)).toEqual({
          ecomCheckout: { checkoutId: "cart-1" },
          callbacks: CALLBACKS,
        });
        return jsonResponse({ redirectSession: { fullUrl: "https://wix.example/pay" } });
      });
      // `window.location` mockado como objeto plano: sem isso, a atribuição
      // real de `redirectToCheckoutPayment` dispara "Not implemented:
      // navigation" no jsdom. Com o mock, dá pra afirmar o href final também.
      const locationMock = { href: "" };
      vi.stubGlobal("location", locationMock);
      vi.stubGlobal("fetch", fetchMock);

      await redirectToCheckoutPayment("cart-1", CALLBACKS);

      expect(locationMock.href).toBe("https://wix.example/pay");
    });

    it("lança quando a resposta não tem redirectSession.fullUrl", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({})));

      await expect(redirectToCheckoutPayment("cart-1", CALLBACKS)).rejects.toThrow();
    });
  });

  describe("getPlacedOrder", () => {
    it("devolve checkout, número e status do pedido de quem está logado", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        expect(url).toBe(`${WIX_API_BASE}/ecom/v1/orders/order-1`);
        expect(init?.method).toBe("GET");
        return jsonResponse({ order: { id: "order-1", checkoutId: "checkout-1", number: 1042, status: "APPROVED" } });
      });
      vi.stubGlobal("fetch", fetchMock);

      await expect(getPlacedOrder("order-1")).resolves.toEqual({
        checkoutId: "checkout-1",
        number: "1042",
        status: "APPROVED",
      });
    });

    it.each([400, 403, 404])("trata %i como pedido que não é desta pessoa", async (status) => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ message: "nope" }, status)));

      await expect(getPlacedOrder("order-de-outro")).resolves.toBeNull();
    });

    it("propaga falha do servidor em vez de dizer que o pedido não existe", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ message: "server error" }, 500)));

      await expect(getPlacedOrder("order-1")).rejects.toThrow();
    });

    it("propaga o 402 (site sem plano ativo) em vez de dizer que o pedido não existe", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ message: "payment required" }, 402)));

      await expect(getPlacedOrder("order-1")).rejects.toBeInstanceOf(WixApiError);
    });
  });

  describe("startWixCheckout", () => {
    it("cria o carrinho, entrega o id e só então redireciona", async () => {
      const calledUrls: string[] = [];
      const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calledUrls.push(`${init?.method ?? "POST"} ${url}`);
        if (url === CARTS_URL) return jsonResponse({ cart: { id: "cart-1" } });
        if (url === REDIRECT_SESSION_URL) {
          return jsonResponse({ redirectSession: { fullUrl: "https://wix.example/pay" } });
        }
        throw new Error(`unexpected url: ${url}`);
      });
      const locationMock = { href: "" };
      vi.stubGlobal("location", locationMock);
      vi.stubGlobal("fetch", fetchMock);

      const onCheckoutCreated = vi.fn(() => {
        // Precisa rodar antes do redirecionamento, enquanto o documento existe.
        expect(locationMock.href).toBe("");
      });

      await startWixCheckout(LINES, ADDRESS, CALLBACKS, onCheckoutCreated);

      expect(onCheckoutCreated).toHaveBeenCalledExactlyOnceWith("cart-1");
      expect(calledUrls).toEqual([`POST ${CARTS_URL}`, `POST ${REDIRECT_SESSION_URL}`]);
      expect(locationMock.href).toBe("https://wix.example/pay");
    });

    it("não guarda nada nem redireciona quando a Wix recusa o carrinho", async () => {
      const fetchMock = vi.fn(async () => jsonResponse(insufficientInventoryBody("prod-1", 2, 1), 428));
      vi.stubGlobal("fetch", fetchMock);
      const onCheckoutCreated = vi.fn();

      await expect(startWixCheckout(LINES, ADDRESS, CALLBACKS, onCheckoutCreated)).rejects.toBeInstanceOf(
        CheckoutItemsUnavailableError,
      );

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(onCheckoutCreated).not.toHaveBeenCalled();
    });
  });
});
