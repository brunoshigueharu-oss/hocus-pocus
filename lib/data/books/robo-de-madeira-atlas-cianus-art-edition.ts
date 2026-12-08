import type { BookInput } from "../schemas";
import { roboDeMadeiraAtlasCianus } from "./robo-de-madeira-atlas-cianus";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const roboDeMadeiraAtlasCianusArtEdition = {
  slug: "robo-de-madeira-atlas-cianus-art-edition",
  title: "Robô de Madeira: Art Edition",
  subtitle: "Atlas Cianus",
  universeSlug: "robo-de-madeira",
  editionOf: "robo-de-madeira-atlas-cianus",
  author: GUSTAVO,
  synopsis: roboDeMadeiraAtlasCianus.synopsis,
  excerpt:
    "Esta edição faz parte de uma tiragem limitada e numerada. O livro é \"enquadrado\" em uma caixa com acabamentos metalizados e ornamentações inspiradas na estética náutica, enquanto uma luva de acetato envolve o exemplar numa espécie de \"relicário\".\n\nA edição acompanha ainda um card dourado, certificado numerado e uma experiência em realidade aumentada que faz surgir, em 3D, o navio Lagosta Negra, sobre a capa do livro. Ao utilizar o aplicativo no celular Android, o leitor poderá visualizar a embarcação emergindo diretamente sobre a edição física.\n\nNeste primeiro volume, você será apresentado a uma sombria jornada de navegação rumo aos territórios proibidos da Faccia Incógnita, onde uma tripulação marcada pela perda e pela obsessão atravessa mares desconhecidos em busca da lendária criatura Leviatã. O livro em capa dura foi desenvolvido para remeter visualmente a um antigo artefato náutico. A capa combina relevos, hot stamp e aplicações de verniz que simulam madeira entalhada, enquanto a lombada em tecido, no formato meia casaca, recebe acabamento serigráfico. O projeto gráfico busca transformar o objeto físico do livro em uma extensão da atmosfera da narrativa.\n\nA edição também utiliza mais de três tipos de papel nas páginas, além de aplicações de tinta dourada.",
  coverAlt:
    "Capa do livro Robô de Madeira: Atlas Cianus, Art Edition, de Gustavo Ravaglio",
  coverTone: "navy",
  coverVideo: {
    src: "/videos/livros/robo-de-madeira-atlas-cianus-art-edition.mp4",
    // O enquadramento do estojo lê como maior que o dos livros vizinhos —
    // reduz um pouco o zoom pra equilibrar o tamanho aparente na vitrine.
    scale: 0.92,
    back: {
      src: "/videos/livros/verso/robo-de-madeira-atlas-cianus-art-edition.mp4",
    },
  },
  videoBannerSrc: "/videos/faixas/robo-de-madeira-atlas-cianus-art-edition-v2.mp4",
  // Mesmas fotos de "outras visões" da edição padrão — o exemplar
  // fotografado é o mesmo miolo/capa, a caixa e a luva da Art Edition ainda
  // não foram fotografadas separadamente.
  gallery: roboDeMadeiraAtlasCianus.gallery,
  // Mergulho no fundo do mar da Faccia Incógnita: mesma gramática dos livros
  // de O Planta (ver nota em `um-bipede-entre-plantas`) — o sinal do `shift`
  // é preso à borda do `origin`. Bolhas e algas sobem e saem pelo topo; o
  // rochedo, o Leviatã e os corais da frente descem e saem pela base, cada
  // camada mais à frente com deslocamento e zoom maiores. As duas criaturas
  // encostam nas duas bordas horizontais, então descem pouco e contam com o
  // `zoom` ancorado na base, que as estica para cima e mantém o recorte
  // colado no topo o percurso inteiro.
  parallax: [
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/2-bolhas.png",
      shift: -20,
      shiftX: 6,
      zoom: 0.05,
      origin: "top",
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/3-algas.png",
      shift: -30,
      shiftX: -8,
      zoom: 0.08,
      origin: "top",
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/4-rochedo-criatura.png",
      shift: 26,
      shiftX: 8,
      zoom: 0.14,
      origin: "bottom",
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/5-leviata.png",
      shift: 40,
      shiftX: -10,
      zoom: 0.2,
      origin: "bottom",
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus-art-edition/6-corais-frente.png",
      shift: 72,
      shiftX: 10,
      zoom: 0.18,
      origin: "bottom",
    },
  ],
  // No mobile o recorte central cai no vão de água entre as duas criaturas:
  // ancorado à direita, o rochedo com a criatura entra inteiro em quadro.
  parallaxMobileAnchor: "right",
  specs: {
    pages: 188,
    isbn: "978-6500212501",
    format:
      "Moldura cartonada com laminação metálica, luva em acetato. Livro: capa dura e lombada de tecido.",
    dimensions: "34,2 cm • 42,6 cm • 9,2 cm",
    weight: "1450 g",
    language: "Português (Brasil)",
    edition: "1a. edição",
    publishedAt: "2022-06-01",
  },
  price: { amount: 43990, currency: "BRL" },
  originalPrice: { amount: 64990, currency: "BRL" },
  freeShipping: true,
  wixProductId: "9d1a6081-7973-46f1-9539-33bf432686c6",
  status: "disponivel",
  featuredCardImage: {
    src: "/images/livros/home/robo-de-madeira-atlas-cianus-art-edition.png",
    alt: "Capa do livro Robô de Madeira: Atlas Cianus, Art Edition, de Gustavo Ravaglio",
  },
  upsell: signedSketchUpsell({
    bookName: "Robô de Madeira: Art Edition",
    wixProductId: "9c0a330a-2572-4151-a8c6-80fd33fea136",
  }),
} satisfies BookInput;
