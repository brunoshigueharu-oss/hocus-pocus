import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ecom = vi.hoisted(() => ({ startWixCheckout: vi.fn() }));

vi.mock("@/lib/wix/ecom", () => ecom);

import { CartProvider } from "@/lib/cart/cart-context";
import type { CartCatalog } from "@/lib/cart/cart-line";

import { CheckoutContent } from "./checkout-content";

const catalog: CartCatalog = {
  "book:a": { title: "Livro A", unitPriceCents: 1000, available: true, wixProductId: "wix-a" },
};

const ADDRESS = {
  street: "Rua das Flores",
  number: "10",
  neighborhood: "Centro",
  city: "Curitiba",
  state: "PR",
  postalCode: "80000-000",
};

let container: HTMLDivElement;
let root: Root;

// React escuta o setter nativo: atribuir `.value` direto não dispara onChange.
function setNativeValue(field: HTMLInputElement | HTMLSelectElement, value: string) {
  const prototype = field instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(field, value);
  field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

async function submitAddress() {
  await act(async () => {
    for (const [id, value] of Object.entries(ADDRESS)) {
      setNativeValue(container.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!, value);
    }
  });
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

const submitButton = () => container.querySelector<HTMLButtonElement>('button[type="submit"]')!;

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  ecom.startWixCheckout.mockReset();
  localStorage.setItem("hocus-pocus:cart", JSON.stringify([{ type: "book", slug: "a", quantity: 2 }]));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(() =>
    root.render(
      <CartProvider catalog={catalog}>
        <CheckoutContent />
      </CartProvider>,
    ),
  );
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("CheckoutContent", () => {
  it("manda para a Wix as linhas compráveis e o endereço no formato dela", async () => {
    // Caminho feliz: a página sai para o pagamento e a chamada nunca resolve.
    ecom.startWixCheckout.mockReturnValue(new Promise(() => {}));

    await submitAddress();

    expect(ecom.startWixCheckout).toHaveBeenCalledOnce();
    const [lines, address, callbacks] = ecom.startWixCheckout.mock.calls[0];
    expect(lines).toEqual([{ catalogItemId: "wix-a", quantity: 2 }]);
    expect(address).toMatchObject({ country: "BR", subdivision: "BR-PR", postalCode: "80000000" });
    expect(callbacks).toEqual({
      thankYouPageUrl: `${window.location.origin}/checkout/confirmacao`,
      postFlowUrl: `${window.location.origin}/checkout`,
    });
    expect(submitButton().disabled).toBe(true);
  });

  it("libera o envio de novo quando a página volta do cache do navegador", async () => {
    ecom.startWixCheckout.mockReturnValue(new Promise(() => {}));
    await submitAddress();
    expect(submitButton().disabled).toBe(true);

    // Página nova (não veio do cache): nada muda.
    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
    });
    expect(submitButton().disabled).toBe(true);

    await act(async () => {
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
    expect(submitButton().disabled).toBe(false);
    expect(submitButton().textContent).toBe("Ir para pagamento");
  });

  it("avisa e libera o envio quando o checkout não pôde começar", async () => {
    ecom.startWixCheckout.mockRejectedValue(new Error("Wix fora do ar"));

    await submitAddress();

    expect(container.textContent).toContain("Não foi possível iniciar o pagamento. Tente novamente.");
    expect(submitButton().disabled).toBe(false);
  });
});
