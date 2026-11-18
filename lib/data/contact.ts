import { z } from "zod";

const contactChannelSchema = z.object({
  /** Identificador estável do canal — é por ele que o resto do site o cita. */
  key: z.enum(["originais", "pedidos", "imprensa"]),
  label: z.string().min(1),
  email: z.email(),
  note: z.string().min(1),
});
export type ContactChannel = z.infer<typeof contactChannelSchema>;

/**
 * Canais diretos da editora, na ordem da página de Contato. Único lugar onde
 * os endereços aparecem: rodapé, página de Contato e o aviso do formulário
 * leem daqui — trocar de domínio é mexer só neste arquivo.
 */
export const CONTACT_CHANNELS: readonly ContactChannel[] = contactChannelSchema.array().parse([
  {
    key: "originais",
    label: "Originais",
    email: "originais@hocuspocus.com.br",
    note: "Envie sinopse, três capítulos e uma linha sobre o universo.",
  },
  {
    key: "pedidos",
    label: "Pedidos e envios",
    email: "pedidos@hocuspocus.com.br",
    note: "Dúvida sobre rastreio, troca ou exemplar danificado.",
  },
  {
    key: "imprensa",
    label: "Imprensa",
    email: "imprensa@hocuspocus.com.br",
    note: "Resenhas, entrevistas e material de divulgação.",
  },
]);

const PRIMARY_CHANNEL_KEY: ContactChannel["key"] = "pedidos";

function getPrimaryContactEmail(): string {
  const channel = CONTACT_CHANNELS.find((candidate) => candidate.key === PRIMARY_CHANNEL_KEY);
  if (!channel) {
    throw new Error(`Canal de contato principal não cadastrado: ${PRIMARY_CHANNEL_KEY}`);
  }
  return channel.email;
}

/** Endereço geral da editora: o do rodapé e o indicado a quem não conseguiu
 * usar o formulário. */
export const PRIMARY_CONTACT_EMAIL = getPrimaryContactEmail();
