import { z } from "zod";

const contactChannelSchema = z.object({
  /** Identificador estável do canal — é por ele que o resto do site o cita. */
  key: z.enum(["originais", "pedidos", "imprensa"]),
  label: z.string().min(1),
  /** Opcional até a editora ter domínio e e-mails próprios: canal sem
   * endereço não aparece no site. */
  email: z.email().optional(),
  note: z.string().min(1),
});

/** Canal pronto para aparecer no site: com endereço. */
export type ContactChannel = z.infer<typeof contactChannelSchema> & { email: string };

const EDITORA_EMAIL = "hocuspocuseditora@gmail.com";

/**
 * Canais diretos da editora, na ordem da página de Contato. Único lugar onde
 * os endereços aparecem: rodapé, página de Contato e os avisos do formulário
 * leem daqui — trocar de domínio é mexer só neste arquivo.
 *
 * Um endereço só para todos os canais. Trocado em 2026-12-08, a pedido do
 * usuário, de hocusp1r1studio@gmail.com (o login da conta Wix) para o
 * e-mail de contato da editora.
 */
const ALL_CHANNELS = contactChannelSchema.array().parse([
  {
    key: "originais",
    label: "Originais",
    email: EDITORA_EMAIL,
    note: "Envie sinopse, três capítulos e uma linha sobre o universo.",
  },
  {
    key: "pedidos",
    label: "Pedidos e envios",
    email: EDITORA_EMAIL,
    note: "Dúvida sobre rastreio, troca ou exemplar danificado.",
  },
  {
    key: "imprensa",
    label: "Imprensa",
    email: EDITORA_EMAIL,
    note: "Resenhas, entrevistas e material de divulgação.",
  },
]);

/** Canais com endereço — os únicos que o site mostra. */
export const CONTACT_CHANNELS: readonly ContactChannel[] = ALL_CHANNELS.filter(
  (channel): channel is ContactChannel => channel.email !== undefined,
);

/** Endereço geral da editora (rodapé e avisos do formulário): o do canal de
 * pedidos, quando já houver um. */
export const PRIMARY_CONTACT_EMAIL: string | undefined = CONTACT_CHANNELS.find(
  (channel) => channel.key === "pedidos",
)?.email;
