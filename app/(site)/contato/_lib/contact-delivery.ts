import "server-only";

import { mintToken, WixApiError } from "@/lib/wix/client";
import { WIX_API_BASE, WIX_CLIENT_ID, WIX_SERVER_TIMEOUT_MS } from "@/lib/wix/config";

import type { ContactInput } from "./contact-schema";

export type ContactMessage = Omit<ContactInput, "website">;

/**
 * Entrega a mensagem à equipe. Deve REJEITAR quando o provedor não aceitar o
 * envio — a Server Action só responde "sucesso" se esta Promise resolver.
 */
export type ContactDelivery = (message: ContactMessage) => Promise<void>;

/** Formulário "Contato do site" no Wix Forms, criado em 2026-12-08 pela API.
 * As mensagens ficam no painel da Wix: Formulários → Contato do site →
 * Envios (`/dashboard/<site>/wix-forms/form/<id>/submissions`). */
const CONTACT_FORM_ID = "838f4fc4-b61b-47bf-ae0e-8b7c81e13940";

/** A chave de cada campo no formulário da Wix (o `target`, não o rótulo).
 * Mudar um campo lá exige mudar aqui, senão a Wix recusa o envio. */
const FORM_FIELD_TARGETS = {
  name: "nome_f7f1",
  email: "email_0737",
  subject: "assunto_066c",
  message: "mensagem_e3af",
} as const satisfies Record<keyof ContactMessage, string>;

const CREATE_SUBMISSION_URL = `${WIX_API_BASE}/form-submission-service/v4/submissions`;

/**
 * Envia pelo Wix Forms como um visitante anônimo: o mesmo acesso público que
 * o navegador teria, sem chave de administrador (Create Submission só pede o
 * escopo "View Forms", que todo visitante tem). Roda no servidor, então o
 * visitante não vê para onde a mensagem vai. A Wix avisa por e-mail quem
 * estiver nas notificações do formulário.
 * Docs: https://dev.wix.com/docs/api-reference/crm/forms/form-submissions/create-submission
 */
async function deliverToWixForms(message: ContactMessage): Promise<void> {
  // Um prazo só para as duas chamadas: a Wix travada não pode prender o envio.
  const signal = AbortSignal.timeout(WIX_SERVER_TIMEOUT_MS);
  const { accessToken } = await mintToken({ clientId: WIX_CLIENT_ID, grantType: "anonymous" }, signal);

  const submissions = Object.fromEntries(
    (Object.keys(FORM_FIELD_TARGETS) as (keyof ContactMessage)[]).map((field) => [
      FORM_FIELD_TARGETS[field],
      message[field],
    ]),
  );

  const res = await fetch(CREATE_SUBMISSION_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: accessToken },
    body: JSON.stringify({ submission: { formId: CONTACT_FORM_ID, submissions } }),
    signal,
  });

  if (!res.ok) throw await WixApiError.fromResponse(res);
}

/** `null` desliga o formulário: a página mostra os e-mails no lugar dele e a
 * action recusa o envio em vez de confirmar uma mensagem que ninguém recebe. */
export const contactDelivery: ContactDelivery | null = deliverToWixForms;
