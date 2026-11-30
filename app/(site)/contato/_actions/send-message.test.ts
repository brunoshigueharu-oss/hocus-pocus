import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ContactInput } from "../_lib/contact-schema";

const delivery = vi.hoisted(() => ({
  current: null as ((message: unknown) => Promise<void>) | null,
}));

const contact = vi.hoisted(() => ({
  primaryEmail: undefined as string | undefined,
}));

vi.mock("../_lib/contact-delivery", () => ({
  get contactDelivery() {
    return delivery.current;
  },
}));

vi.mock("@/lib/data/contact", () => ({
  get PRIMARY_CONTACT_EMAIL() {
    return contact.primaryEmail;
  },
}));

import { sendMessage } from "./send-message";

const VALID: ContactInput = {
  name: "Ana Souza",
  email: "ana@exemplo.com",
  subject: "Pedido e envio",
  message: "Meu exemplar chegou com a lombada amassada.",
  website: "",
};

describe("sendMessage", () => {
  beforeEach(() => {
    delivery.current = null;
    contact.primaryEmail = undefined;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("não confirma envio enquanto não há provedor configurado", async () => {
    const result = await sendMessage(VALID);

    expect(result.success).toBe(false);
    expect(result.message).toBe("O formulário ainda não está disponível e sua mensagem não foi enviada.");
  });

  it("aponta o canal da editora quando há um endereço publicado", async () => {
    contact.primaryEmail = "pedidos@editora.example";

    const result = await sendMessage(VALID);

    expect(result.success).toBe(false);
    expect(result.message).toContain("Escreva para pedidos@editora.example.");
  });

  it("não entrega dados inválidos ao provedor", async () => {
    delivery.current = vi.fn(async () => {});

    const result = await sendMessage({ ...VALID, email: "sem-arroba", message: "curta" });

    expect(result.success).toBe(false);
    expect(result.errors).toHaveProperty("email");
    expect(result.errors).toHaveProperty("message");
    expect(delivery.current).not.toHaveBeenCalled();
  });

  it("só confirma depois que o provedor aceita a mensagem", async () => {
    delivery.current = vi.fn(async () => {});

    const result = await sendMessage(VALID);

    expect(delivery.current).toHaveBeenCalledWith({
      name: VALID.name,
      email: VALID.email,
      subject: VALID.subject,
      message: VALID.message,
    });
    expect(result.success).toBe(true);
  });

  it("não exibe sucesso quando o provedor falha", async () => {
    contact.primaryEmail = "pedidos@editora.example";
    delivery.current = vi.fn(async () => {
      throw new Error("provider down");
    });

    const result = await sendMessage(VALID);

    expect(result.success).toBe(false);
    expect(result.message).toBe(
      "Não foi possível enviar sua mensagem. Tente novamente ou escreva para pedidos@editora.example.",
    );
  });

  it("descarta envio de bot (honeypot) sem acionar o provedor", async () => {
    delivery.current = vi.fn(async () => {});

    const result = await sendMessage({ ...VALID, website: "http://spam.example" });

    expect(result.success).toBe(true);
    expect(delivery.current).not.toHaveBeenCalled();
  });
});
