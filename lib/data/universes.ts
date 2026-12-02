import { universeSchema, type Universe } from "./schemas";

/**
 * Arte do universo O Planta: ilustração do bloco "Sobre o Universo" e
 * composição decorativa "família" (fundo + capas).
 *
 * O material é do universo, não de um título — por isso vive aqui, compartilhado
 * por toda página de livro de O Planta. Universo sem essa arte não mostra o
 * bloco "Sobre o Universo" e cai no grid de `RelatedBooks`.
 */
const PLANTA_UNIVERSE_SHOWCASE = {
  title: "Sobre o Universo do Planta",
  image: {
    src: "/images/universo/o-planta.png",
    alt: "Ilustração do universo de Planta, com objetos do dia a dia de Planta espalhados sobre uma folha",
  },
};

/**
 * Cada capa aqui é um print do vídeo de capa (`coverVideo.src`) do próprio livro, no frame em
 * que o giro passa pelo zero (a pose de frente: topo e base da silhueta
 * horizontais, por volta de n=47–53 nos renders atuais), com o fundo branco
 * recortado para alfa — por isso o PNG é só o livro, sem sombra embutida: a
 * sombra é do CSS, em `universe-family-section.tsx`, e pode ser ajustada sem
 * refazer arte. Trocar a capa aqui é reextrair o print do vídeo novo, nunca
 * pedir arte nova.
 *
 * `position` está em % do palco (não da arte: abaixo do `sm` o palco fica
 * mais alto que os 1920×1080 do fundo). Ao trocar o recorte de uma capa,
 * pense na *altura* do livro e recalcule `width` pela proporção do PNG novo:
 * é a altura que dá a sensação de tamanho na composição — a largura muda
 * sozinha conforme o ângulo da pose.
 *
 * A composição está no limite vertical: a legenda de duas linhas da capa de
 * cima passa a ~1,2% do topo da fileira de baixo. Crescer as capas ou subir
 * a fileira de baixo faz o texto entrar embaixo da capa do Vol. 1 — conferir
 * as duas fileiras juntas depois de mexer em `top`/`width`.
 */
const PLANTA_UNIVERSE_FAMILY = {
  backgroundSrc: "/images/universo/familia/o-planta/fundo.svg",
  covers: [
    {
      bookSlug: "um-bipede-entre-plantas",
      caption: "O Planta: Um Bípede Entre Plantas",
      image: {
        src: "/images/universo/familia/o-planta/um-bipede-entre-plantas.png",
        alt: "Capa de O Planta: Um Bípede Entre Plantas",
        width: 538,
        height: 760,
      },
      position: { top: 0.2, left: 46.9, width: 17.6 },
    },
    {
      bookSlug: "necroplanta",
      caption: "Necroplanta",
      image: {
        src: "/images/universo/familia/o-planta/necroplanta.png",
        alt: "Capa de Necroplanta",
        width: 536,
        height: 760,
      },
      position: { top: 50.2, left: 30.0, width: 17.0 },
    },
    {
      bookSlug: "os-contos-do-planta-1",
      caption: "Os Contos do Planta, Vol. 1",
      image: {
        src: "/images/universo/familia/o-planta/os-contos-do-planta-1.png",
        alt: "Capa de Os Contos do Planta, Vol. 1",
        width: 538,
        height: 760,
      },
      position: { top: 50.2, left: 60.9, width: 17.1 },
    },
    {
      bookSlug: "os-contos-do-planta-2",
      caption: "Os Contos do Planta, Vol. 2",
      image: {
        src: "/images/universo/familia/o-planta/os-contos-do-planta-2.png",
        alt: "Capa de Os Contos do Planta, Vol. 2",
        width: 538,
        height: 760,
      },
      position: { top: 50.2, left: 80.4, width: 17.1 },
    },
  ],
};

/** "Entenda as Coleções do Planta" — as duas linhas do universo (Graphic
 * Novel e Contos do Planta) e por onde começar. */
const PLANTA_COLLECTIONS_GUIDE = {
  videoSrc: "/videos/colecoes/planta-rotacao.mp4",
  heading: "Entenda as Coleções do Planta",
  paragraphs: [
    "O universo de Planta é dividido em duas coleções principais: Graphic Novel e Contos do Planta.",
    "As duas linhas são complementares e expandem o universo da obra em diferentes direções, proporcionando experiências de leitura distintas. Embora compartilhem parte dos personagens principais, cada coleção apresenta seus próprios personagens, histórias e acontecimentos dentro do universo de Planta.",
    "Os Contos do Planta apresentam histórias mais curtas e fechadas em cada edição. Apesar de existir um arco maior conectando os volumes, esta coleção possui uma estrutura mais episódica, explorando personagens, situações e mistérios do universo de forma dinâmica e acessível.",
    "Já a coleção Graphic Novel acompanha o grande arco canônico do universo de Planta. As edições possuem histórias mais longas e complexas, permitindo que os acontecimentos se desenvolvam de forma mais ampla ao longo da narrativa.",
  ],
  whereToStart: "Por onde começar?",
  whereToStartBody:
    "Pela coleção que mais despertar o seu interesse. Ambas foram pensadas para orientar o leitor dentro do contexto dos personagens, permitindo diferentes portas de entrada para o universo.",
};

const RAW_UNIVERSES = [
  {
    slug: "necroplanta",
    order: 1,
    name: "O Planta",
    tagline: "Horror botânico contado em capítulos ilustrados.",
    description:
      "Planta é um vegetal que não queria ser apenas uma planta. Ele queria explorar o mundo, viver aventuras e descobrir o que existia além da cerca que delimitava seu pequeno universo. O protagonista acreditava que o mundo terminava logo ali, até ouvir dos pássaros histórias sobre como tudo era vasto, misterioso e extraordinário. Sem esperança de mudar seu destino, sua vida se transforma ao conhecer Dr. Mantis, um cientista com aparência de louva-a-deus que, ao perceber em Planta uma inteligência e uma vontade incomuns, cria um corpo para que ele pudesse finalmente se expressar e explorar o mundo. E isso é apenas o começo: uma grande saga de fantasia reconhecida pelos principais prêmios do país e elogiada por importantes artistas da indústria dos quadrinhos.",
    tone: "garnet",
    collectionsGuide: PLANTA_COLLECTIONS_GUIDE,
    showcase: PLANTA_UNIVERSE_SHOWCASE,
    family: PLANTA_UNIVERSE_FAMILY,
  },
  {
    slug: "robo-de-madeira",
    order: 2,
    name: "Robô de Madeira",
    tagline: "Mitologia mecânica e relíquias esquecidas.",
    description:
      "Autômatos entalhados por gente que já morreu, ainda cumprindo ordens que ninguém lembra de ter dado.",
    tone: "navy",
    image: {
      src: "/images/universo/robo-de-madeira.jpg",
      alt: "Arte do universo Robô de Madeira: estojo Art Edition com a capa de Atlas Cianus, sobre ilustração de linhas douradas em fundo azul",
      title: "Robô de Madeira - Art Edition",
      author: "Gustavo Ravaglio",
    },
  },
  {
    slug: "caixa-de-reliquias",
    order: 3,
    name: "Caixa de Relíquias",
    tagline: "Curiosidades e artefatos de um gabinete impossível.",
    description:
      "Um inventário de objetos que não deveriam existir, catalogados por um arquivista que desconfia do próprio catálogo.",
    tone: "brown",
  },
  {
    slug: "contos-noturnos",
    order: 4,
    name: "Contos Noturnos",
    tagline: "Histórias curtas para colecionar uma a uma.",
    description:
      "Volumes finos, de leitura única, pensados para caber no bolso e não sair da cabeça.",
    tone: "forest",
  },
  {
    slug: "mares-de-vidro",
    order: 5,
    name: "Marés de Vidro",
    tagline: "Naufrágios que se recusam a terminar de afundar.",
    description:
      "Um litoral onde a maré devolve mais do que leva. Cada capítulo é um casco diferente, encontrado por gente que não devia ter procurado.",
    tone: "navy",
  },
  {
    slug: "circo-de-sombras",
    order: 6,
    name: "Circo de Sombras",
    tagline: "Uma turnê que nunca anuncia a próxima cidade.",
    description:
      "As luzes se acendem sem aviso, o público some sem se despedir e o número principal muda de nome a cada apresentação.",
    tone: "garnet",
  },
  {
    slug: "biblioteca-submersa",
    order: 7,
    name: "Biblioteca Submersa",
    tagline: "Acervo proibido, catalogado debaixo d'água.",
    description:
      "Um arquivo afundado de propósito, com empréstimos que só podem ser feitos por quem já sabe nadar de volta.",
    tone: "brown",
  },
  {
    slug: "jardim-de-ossos",
    order: 8,
    name: "Jardim de Ossos",
    tagline: "Um cemitério que floresce fora de época.",
    description:
      "Canteiros regados com memória alheia, onde cada muda carrega um nome que ninguém se lembra de ter enterrado.",
    tone: "forest",
  },
  {
    slug: "yanayag",
    order: 9,
    name: "Yanayag",
    tagline:
      "Um reino de bruxos, maldições e mundos que parecem existir além dos mapas conhecidos.",
    description:
      "Primeiro título do catálogo assinado fora do universo de Gustavo Ravaglio.",
    tone: "forest",
  },
];

export const UNIVERSES: readonly Universe[] = universeSchema
  .array()
  // Slug duplicado sobrescreveria silenciosamente uma entrada em UNIVERSES_BY_SLUG.
  .refine((universes) => new Set(universes.map((universe) => universe.slug)).size === universes.length, {
    message: "Slug de universo duplicado em lib/data/universes.ts",
  })
  .parse(RAW_UNIVERSES)
  .sort((a, b) => a.order - b.order);

export const UNIVERSE_SLUGS: ReadonlySet<string> = new Set(
  UNIVERSES.map((universe) => universe.slug),
);

export const UNIVERSES_BY_SLUG: ReadonlyMap<string, Universe> = new Map(
  UNIVERSES.map((universe) => [universe.slug, universe]),
);
