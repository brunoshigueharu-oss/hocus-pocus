"use server";

import { z } from "zod";

import { PRIMARY_CONTACT_EMAIL } from "@/lib/data/contact";

import { contactDelivery } from "../_lib/contact-delivery";
import {
  contactSchema,
  type ContactInput,
  type ContactResult,
} from "../_lib/contact-schema";

/** Para onde mandar quem não conseguiu usar o formulário — só quando a
 * editora já tem um endereço publicado (ver `lib/data/contact.ts`). */
function withFallbackEmail(message: string, fallback: string): string {
  return PRIMARY_CONTACT_EMAIL ? `${message} ${fallback} ${PRIMARY_CONTACT_EMAIL}.` : `${message}.`;
}

export async function sendMessage(input: ContactInput): Promise<ContactResult> {
  // Revalidação no servidor: a validação do cliente é conveniência de UX, não
  // barreira de segurança — a action pode ser chamada diretamente.
  const validation = contactSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      message: "Confira os campos destacados.",
      // Zod 4: `.flatten()` está descontinuado em favor de `z.flattenError`.
      errors: z.flattenError(validation.error).fieldErrors,
    };
  }

  const { website, ...message } = validation.data;

  // Honeypot preenchido = bot. Responde como sucesso para não dar pista.
  if (website) {
    return { success: true, message: "Mensagem enviada." };
  }

  // Sem provedor não há entrega — nunca confirmar o que não foi enviado.
  if (!contactDelivery) {
    return {
      success: false,
      message: withFallbackEmail(
        "O formulário ainda não está disponível e sua mensagem não foi enviada",
        "Escreva para",
      ),
    };
  }

  try {
    await contactDelivery(message);
  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: withFallbackEmail(
        "Não foi possível enviar sua mensagem. Tente novamente",
        "ou escreva para",
      ),
    };
  }

  return {
    success: true,
    message: "Mensagem enviada. Respondemos em até cinco dias úteis.",
  };
}
