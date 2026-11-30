// lib/wix/ecom.ts
// Cliente REST do eCommerce da Wix (carrinho + checkout) — client-only, mesmo
// padrão de lib/wix/members-auth.ts: usa o token do visitante/membro atual
// (via wixApiRequest/localStorage), então roda só no browser. Nunca chamar a
// partir de Server Action/Route Handler.
import { z } from "zod";

import { requestRedirectUrl, wixApiRequest, WixApiError } from "./client";
import { WIX_STORES_APP_ID } from "./config";

export type WixLineItemInput = { catalogItemId: string; quantity: number };

/** Shape de `EcommercePlatformCommonAddressInput` da Wix — ver
 * app/(site)/checkout/_lib/to-wix-address.ts para o mapeamento a partir do
 * formulário BR. Sem campo de bairro/complemento dedicado: vão em `addressLine2`. */
export type WixAddress = {
  country: string; // ISO-3166 alpha-2 ("BR")
  countryFullname?: string;
  subdivision: string; // ISO 3166-2 ("BR-SP")
  city: string;
  postalCode: string;
  streetAddress: { name: string; number: string };
  addressLine2?: string;
};

/** Apaga o carrinho "current" do visitante/membro antes de recriar do zero a
 * partir do carrinho local — evita somar quantidade de uma tentativa de
 * checkout anterior abandonada. 404 (ainda sem carrinho) é esperado. */
export async function clearCurrentCart(): Promise<void> {
  try {
    await wixApiRequest("/ecom/v1/carts/current", { method: "DELETE" });
  } catch (e) {
    if (!(e instanceof WixApiError) || e.status !== 404) throw e;
  }
}

export async function addLineItemsToCart(items: readonly WixLineItemInput[]): Promise<void> {
  if (items.length === 0) {
    throw new Error("Nenhum item disponível para compra nesta lista.");
  }
  await wixApiRequest("/ecom/v1/carts/current/add-to-cart", {
    body: {
      lineItems: items.map(({ catalogItemId, quantity }) => ({
        catalogReference: { appId: WIX_STORES_APP_ID, catalogItemId },
        quantity,
      })),
    },
  });
}

const createCheckoutResponseSchema = z.object({ checkoutId: z.string().optional() });

export async function createCheckoutFromCart(shippingAddress: WixAddress): Promise<string> {
  const res = await wixApiRequest("/ecom/v1/carts/current/create-checkout", {
    body: { channelType: "WEB", shippingAddress },
  });
  const { checkoutId } = createCheckoutResponseSchema.parse(res);
  if (!checkoutId) throw new Error("Wix não retornou checkoutId ao criar o checkout.");
  return checkoutId;
}

/** Redireciona o browser pra página de pagamento hospedada pela Wix — a mesma
 * Redirect Session do login e do logout (`requestRedirectUrl`), com payload
 * `ecomCheckout`. `thankYouPageUrl` recebe `?orderId=` quando o
 * pagamento é concluído; `postFlowUrl` é o fallback se for abandonado. O
 * `orderId` da URL não é prova de pagamento — confirme com `getPlacedOrder`. */
export async function redirectToCheckoutPayment(
  checkoutId: string,
  callbacks: { thankYouPageUrl: string; postFlowUrl: string },
): Promise<void> {
  window.location.href = await requestRedirectUrl({ ecomCheckout: { checkoutId }, callbacks });
}

const orderStatusSchema = z.enum(["INITIALIZED", "APPROVED", "CANCELED", "PENDING", "REJECTED"]);
export type WixOrderStatus = z.infer<typeof orderStatusSchema>;

/** O que a confirmação precisa saber de um pedido — recorte de `Order` da Wix
 * (GET /ecom/v1/orders/{id}). `checkoutId` liga o pedido ao checkout que o
 * originou; `number` é o exibido ao comprador e no painel da loja; `status`
 * diz se ele foi aprovado, e fica `undefined` quando vem ausente ou com um
 * valor que este site não conhece. */
const placedOrderSchema = z.object({
  checkoutId: z.string().optional(),
  number: z.union([z.string(), z.number().transform(String)]).optional(),
  status: orderStatusSchema.optional().catch(undefined),
});
export type WixPlacedOrder = z.infer<typeof placedOrderSchema>;

const placedOrderResponseSchema = z.object({ order: placedOrderSchema.optional() });

/** Status HTTP com que a Wix responde por um pedido que não existe ou não é
 * de quem está perguntando. */
const ORDER_NOT_ACCESSIBLE_STATUSES = [400, 403, 404];

/**
 * Busca um pedido com a identidade do visitante/membro atual. A Wix só
 * devolve o pedido a quem o fez — por isso um `orderId` copiado, inventado ou
 * de outra pessoa resulta em `null`, e não em confirmação. Outros erros
 * (rede, 5xx, 402) são propagados: não saber não é o mesmo que "não existe".
 */
export async function getPlacedOrder(orderId: string): Promise<WixPlacedOrder | null> {
  let res: unknown;
  try {
    res = await wixApiRequest(`/ecom/v1/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
  } catch (e) {
    if (e instanceof WixApiError && ORDER_NOT_ACCESSIBLE_STATUSES.includes(e.status)) return null;
    throw e;
  }
  return placedOrderResponseSchema.parse(res).order ?? null;
}

/**
 * Orquestra o checkout completo — limpar o carrinho Wix, recriar a partir das
 * linhas compráveis, criar o checkout e redirecionar pro pagamento. Único
 * ponto que conhece essa sequência (antes vivia espalhada em
 * `checkout-content.tsx`, sem teste da ordem das chamadas nem do que
 * acontece se uma etapa falhar no meio). Caminho feliz não retorna —
 * `redirectToCheckoutPayment` já navegou o browser.
 *
 * `onCheckoutCreated` recebe o `checkoutId` antes do redirecionamento: é a
 * última chance de guardar algo neste documento (ver
 * `lib/cart/pending-checkout.ts`).
 */
export async function startWixCheckout(
  lines: readonly WixLineItemInput[],
  shippingAddress: WixAddress,
  callbacks: { thankYouPageUrl: string; postFlowUrl: string },
  onCheckoutCreated?: (checkoutId: string) => void,
): Promise<void> {
  await clearCurrentCart();
  await addLineItemsToCart(lines);
  const checkoutId = await createCheckoutFromCart(shippingAddress);
  onCheckoutCreated?.(checkoutId);
  await redirectToCheckoutPayment(checkoutId, callbacks);
}
