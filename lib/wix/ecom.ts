// lib/wix/ecom.ts
// Cliente REST do eCommerce da Wix (carrinho + checkout) — client-only, mesmo
// padrão de lib/wix/members-auth.ts: usa o token do visitante/membro atual
// (via wixApiRequest/localStorage), então roda só no browser. Nunca chamar a
// partir de Server Action/Route Handler.
//
// Carrinho e checkout usam o Cart V2: a Wix remove o Cart V1 e o Checkout V1
// em 01/02/2027. No V2 não há checkout separado — o carrinho é o checkout, e o
// id dele é o `checkoutId` que a página de pagamento e o pedido usam. Ver
// https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/purchase-flow/cart-v2/migration-guide
import { z } from "zod";

import { ORDER_STATUSES } from "@/types/member-order";

import { requestRedirectUrl, wixApiRequest, WixApiError } from "./client";
import { WIX_STORES_APP_ID } from "./config";

export type WixLineItemInput = { catalogItemId: string; quantity: number };

/** Endereço de entrega no formato `Address` do Cart V2 da Wix — ver
 * app/(site)/checkout/_lib/to-wix-address.ts para o mapeamento a partir do
 * formulário BR. Sem campo de bairro/complemento dedicado: vão em
 * `addressLine2`. Os nomes do país e do estado a Wix preenche sozinha. */
export type WixAddress = {
  country: string; // ISO-3166 alpha-2 ("BR")
  subdivision: string; // ISO 3166-2 ("BR-SP")
  city: string;
  postalCode: string;
  streetAddress: { name: string; number: string };
  addressLine2?: string;
};

/** Para onde a Wix devolve o comprador depois da página de pagamento. */
export type CheckoutCallbacks = { thankYouPageUrl: string; postFlowUrl: string };

/** "Create Cart" do Cart V2. */
const CREATE_CART_PATH = "/ecom/v2/carts";

const createCartResponseSchema = z.object({ cart: z.object({ id: z.string().min(1) }) });

/** Por que a Wix recusou itens do carrinho: o produto saiu do catálogo, ou a
 * quantidade pedida passa do estoque. */
export type UnavailableItemsReason = "not-in-catalog" | "insufficient-inventory";

export type UnavailableItem = {
  catalogItemId: string;
  /** Quanto ainda há em estoque. Só quando o motivo é a quantidade, e só se a
   * Wix informar. */
  availableQuantity?: number;
};

/**
 * A Wix recusou criar o carrinho por causa de itens. O Cart V1 cortava esses
 * itens em silêncio (e a confirmação descontava do carrinho do site o que não
 * tinha sido comprado); o V2 recusa o carrinho inteiro e diz quais são.
 * `items` fica vazio quando a Wix não informa.
 */
export class CheckoutItemsUnavailableError extends Error {
  constructor(
    readonly reason: UnavailableItemsReason,
    readonly items: readonly UnavailableItem[],
  ) {
    super(`A Wix recusou itens do carrinho (${reason}).`);
    this.name = "CheckoutItemsUnavailableError";
  }
}

const catalogReferenceSchema = z.object({ catalogItemId: z.string() });

/** Recorte do corpo de erro da "Create Cart" quando a recusa é por itens:
 * `ITEM_NOT_FOUND_IN_CATALOG` (HTTP 400) ou `INSUFFICIENT_INVENTORY` (428).
 * Cada código aponta o item de um jeito. `data` malformado vale como
 * ausente: a recusa continua sendo por itens, só não se sabe quais. */
const unavailableItemsErrorSchema = z.object({
  details: z.object({
    applicationError: z.discriminatedUnion("code", [
      z.object({
        code: z.literal("ITEM_NOT_FOUND_IN_CATALOG"),
        data: z
          .object({ invalidItems: z.array(z.object({ catalogReference: catalogReferenceSchema })) })
          .optional()
          .catch(undefined),
      }),
      z.object({
        code: z.literal("INSUFFICIENT_INVENTORY"),
        data: z
          .object({
            invalidItems: z.array(
              z.object({
                id: z.object({ catalogReference: catalogReferenceSchema }),
                // A Wix manda inteiro (250.0); arredondar para baixo e travar
                // no zero garante que o aviso nunca diga "restam 2.5" ou "-1".
                availableQuantity: z
                  .number()
                  .transform((quantity) => Math.max(0, Math.floor(quantity)))
                  .optional(),
              }),
            ),
          })
          .optional()
          .catch(undefined),
      }),
    ]),
  }),
});

/** A recusa da Wix como `CheckoutItemsUnavailableError`, quando é por itens;
 * senão `null`. */
function toUnavailableItemsError(error: unknown): CheckoutItemsUnavailableError | null {
  if (!(error instanceof WixApiError)) return null;
  const parsed = unavailableItemsErrorSchema.safeParse(error.body);
  if (!parsed.success) return null;

  const { applicationError } = parsed.data.details;
  if (applicationError.code === "ITEM_NOT_FOUND_IN_CATALOG") {
    const items = applicationError.data?.invalidItems ?? [];
    return new CheckoutItemsUnavailableError(
      "not-in-catalog",
      items.map(({ catalogReference }) => ({ catalogItemId: catalogReference.catalogItemId })),
    );
  }
  const items = applicationError.data?.invalidItems ?? [];
  return new CheckoutItemsUnavailableError(
    "insufficient-inventory",
    items.map(({ id, availableQuantity }) => ({
      catalogItemId: id.catalogReference.catalogItemId,
      availableQuantity,
    })),
  );
}

/**
 * Cria o carrinho deste checkout (Cart V2), já com os itens e o endereço de
 * entrega, e devolve o id — que é também o id do checkout: é por ele que a
 * página de pagamento abre o carrinho e que o pedido aponta de volta
 * (`order.checkoutId`).
 *
 * É um carrinho avulso, não o "current" do visitante/membro: cada tentativa
 * começa do zero, sem somar com uma tentativa anterior abandonada (no Cart V1
 * isso pedia apagar o carrinho atual antes). Produto fora do catálogo ou
 * acima do estoque faz a Wix recusar o carrinho inteiro — vira
 * `CheckoutItemsUnavailableError`.
 */
export async function createCheckoutCart(
  items: readonly WixLineItemInput[],
  shippingAddress: WixAddress,
): Promise<string> {
  if (items.length === 0) {
    throw new Error("Nenhum item disponível para compra nesta lista.");
  }

  let res: unknown;
  try {
    res = await wixApiRequest(CREATE_CART_PATH, {
      body: {
        cart: { source: { channelType: "WEB" }, deliveryInfo: { address: shippingAddress } },
        catalogItems: items.map(({ catalogItemId, quantity }) => ({
          catalogReference: { appId: WIX_STORES_APP_ID, catalogItemId },
          quantity,
        })),
      },
    });
  } catch (e) {
    throw toUnavailableItemsError(e) ?? e;
  }
  return createCartResponseSchema.parse(res).cart.id;
}

/** Redireciona o browser pra página de pagamento hospedada pela Wix — a mesma
 * Redirect Session do login e do logout (`requestRedirectUrl`), com payload
 * `ecomCheckout`, que recebe o id do carrinho V2 como `checkoutId`.
 * `thankYouPageUrl` recebe `?orderId=` quando o pagamento é concluído;
 * `postFlowUrl` é o fallback se for abandonado. O `orderId` da URL não é
 * prova de pagamento — confirme com `getPlacedOrder`. (O "Get Checkout URL"
 * do Cart V2 não serve aqui: não aceita essas URLs de volta.) */
export async function redirectToCheckoutPayment(
  checkoutId: string,
  callbacks: CheckoutCallbacks,
): Promise<void> {
  window.location.href = await requestRedirectUrl({ ecomCheckout: { checkoutId }, callbacks });
}

/** O que a confirmação precisa saber de um pedido — recorte de `Order` da Wix
 * (GET /ecom/v1/orders/{id}). `checkoutId` liga o pedido ao checkout que o
 * originou; `number` é o exibido ao comprador e no painel da loja; `status`
 * diz se ele foi aprovado, e fica `undefined` quando vem ausente ou com um
 * valor que este site não conhece. */
const placedOrderSchema = z.object({
  checkoutId: z.string().optional(),
  number: z.union([z.string(), z.number().transform(String)]).optional(),
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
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
 * Orquestra o checkout completo — criar o carrinho do checkout a partir das
 * linhas compráveis e redirecionar pro pagamento. Único ponto que conhece
 * essa sequência (antes vivia espalhada em `checkout-content.tsx`, sem teste
 * da ordem das chamadas nem do que acontece se uma etapa falhar no meio).
 * Caminho feliz não retorna — `redirectToCheckoutPayment` já navegou o
 * browser. Recusa por item vira `CheckoutItemsUnavailableError`.
 *
 * `onCheckoutCreated` recebe o id do checkout antes do redirecionamento: é a
 * última chance de guardar algo neste documento (ver
 * `lib/cart/pending-checkout.ts`).
 */
export async function startWixCheckout(
  lines: readonly WixLineItemInput[],
  shippingAddress: WixAddress,
  callbacks: CheckoutCallbacks,
  onCheckoutCreated?: (checkoutId: string) => void,
): Promise<void> {
  const checkoutId = await createCheckoutCart(lines, shippingAddress);
  onCheckoutCreated?.(checkoutId);
  await redirectToCheckoutPayment(checkoutId, callbacks);
}
