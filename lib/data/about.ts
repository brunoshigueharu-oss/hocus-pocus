import { z } from "zod";

const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1),
});

const partnerSchema = z.object({
  name: z.string().min(1),
  logo: z.object({
    src: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  /** Foto ao lado do texto, recortada para preencher a célula da grade. */
  photo: imageSchema,
  paragraphs: z.array(z.string().min(1)).min(1),
});

const aboutSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
  /** Resumo para buscadores: a primeira frase do `lead`. */
  description: z.string().min(1),
  lead: z.string().min(1),
  /**
   * Pilha de ilustrações ao lado do `lead`; a primeira abre a página. Todas
   * deitadas, perto de 1600×1113, a proporção da folha.
   */
  artworks: z.array(imageSchema).min(1),
  partners: z.array(partnerSchema).min(1),
});

export type Artwork = z.infer<typeof imageSchema>;

/**
 * Texto da página "Sobre", como a editora mandou ("Sobre nos", 2026-11-29). Os
 * logos são os da pasta "logos" do mesmo envio, recortados e com fundo
 * transparente (o do Ravaglio Studio vem do PSD).
 */
export const ABOUT = aboutSchema.parse({
  title: "Hocus Pocus",
  subtitle: "Onde a magia dos quadrinhos encontra o design",
  description:
    "A Hocus Pocus nasceu do encontro de duas paixões: contar grandes histórias e criar experiências que ficam na memória.",
  lead: "A Hocus Pocus nasceu do encontro de duas paixões: contar grandes histórias e criar experiências que ficam na memória. Por trás da editora estão dois parceiros que se completam: um conhece profundamente o universo dos quadrinhos e o outro transforma ideias em experiências marcantes.",
  artworks: [
    {
      src: "/images/galeria/necroplanta/03.jpg",
      alt: "Arte interna de Necroplanta: criaturas correm para o ataque, em grafite sobre fundo vermelho",
    },
    {
      src: "/images/galeria/um-bipede-entre-plantas/04.jpg",
      alt: "Arte interna de Um Bípede entre Plantas: um carro antigo conversível entre árvores",
    },
    {
      src: "/images/galeria/os-contos-do-planta-2/04.jpg",
      alt: "Arte interna de Os Contos do Planta 2: as criaturas correm para o ataque, em tons de azul e lilás",
    },
    {
      src: "/images/galeria/um-bipede-entre-plantas/05.jpg",
      alt: "Arte interna de Um Bípede entre Plantas: um navio em chamas e um personagem escrevendo à mesa sob a lua",
    },
  ],
  partners: [
    {
      name: "Central HQs",
      logo: { src: "/images/parceiros/central-hqs.png", width: 494, height: 480 },
      photo: {
        src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/02.jpg",
        alt: "Itens da Caixa de Relíquias: mapa, jornal e a HQ Os Contos do Planta",
      },
      paragraphs: [
        "O Central HQs é um dos maiores canais sobre quadrinhos do Brasil, com mais de uma década de trajetória. Criado por Fernando Bedin, colecionador há mais de 30 anos e dono de um acervo com mais de 25 mil exemplares, o canal vai além da apresentação das publicações e explora narrativas, personagens e aspectos históricos, culturais e artísticos da Nona Arte.",
        "Com esse conhecimento e uma relação próxima com os leitores, o Central HQs será um dos pilares da Hocus Pocus Editora, trazendo a curadoria de quem vive os quadrinhos para publicar obras relevantes, em edições que valorizem a riqueza e a diversidade da Nona Arte.",
      ],
    },
    {
      name: "Ravaglio Studio",
      logo: { src: "/images/parceiros/ravaglio-studio.png", width: 900, height: 302 },
      photo: {
        src: "/images/galeria/robo-de-madeira-atlas-cianus/02.jpg",
        alt: "Detalhe da capa de Robô de Madeira: Atlas Cianus",
      },
      paragraphs: [
        "O Ravaglio Studio é um premiado estúdio de design e criação, reconhecido pela atuação em diferentes áreas. Com expertise em entretenimento e educação, o estúdio vai da leitura estratégica de contextos à execução, transitando por diferentes técnicas para tangibilizar produtos relevantes para sua audiência.",
        "Destaque na área gráfica e autor de projetos que elevam o livro ao seu limite, o estúdio será um dos pilares da Hocus Pocus Editora, trazendo todo o cuidado que a editora deseja entregar aos seus leitores.",
      ],
    },
  ],
});
