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

/**
 * Canais diretos da editora, na ordem da página de Contato. Único lugar onde
 * os endereços aparecem: rodapé, página de Contato e os avisos do formulário
 * leem daqui — trocar de domínio é mexer só neste arquivo.
 *
 * Sem e-mail por enquanto (2026-11-18): os endereços antigos eram
 * placeholders em `hocuspocus.com.br`, domínio de outra empresa. Enquanto a
 * editora não tiver domínio e e-mails próprios, o site não mostra endereço
 * nenhum — preencher `email` aqui e cada canal volta a aparecer.
 */
const ALL_CHANNELS = contactChannelSchema.array().parse([
  {
    key: "originais",
    label: "Originais",
    note: "Envie sinopse, três capítulos e uma linha sobre o universo.",
  },
  {
    key: "pedidos",
    label: "Pedidos e envios",
    note: "Dúvida sobre rastreio, troca ou exemplar danificado.",
  },
  {
    key: "imprensa",
    label: "Imprensa",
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
