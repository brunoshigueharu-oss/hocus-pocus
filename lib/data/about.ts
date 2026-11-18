import { z } from "zod";

const principleSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
});
export type Principle = z.infer<typeof principleSchema>;

/** Princípios editoriais da Hocus Pocus, na ordem da página "Sobre". */
export const PRINCIPLES: readonly Principle[] = principleSchema.array().parse([
  {
    title: "A capa vem antes do fim",
    description:
      "Cada livro é desenhado enquanto ainda está sendo escrito. A imagem não ilustra a história: ela decide para onde a história precisa ir.",
  },
  {
    title: "Tiragem curta, sem reimpressão automática",
    description:
      "Publicamos pouco e numerado. Quando um título esgota, ele só volta se houver motivo editorial, nunca só por demanda.",
  },
  {
    title: "Universo antes de título",
    description:
      "Nenhum livro nasce sozinho. Ele entra num universo que já tem regras, vocabulário e limites, e precisa respeitá-los.",
  },
]);
