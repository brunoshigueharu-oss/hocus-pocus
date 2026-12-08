import type { BookInput } from "../schemas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const roboDeMadeiraAtlasCianus = {
  slug: "robo-de-madeira-atlas-cianus",
  title: "Robô de Madeira",
  subtitle: "Atlas Cianus",
  universeSlug: "robo-de-madeira",
  author: GUSTAVO,
  synopsis:
    "O mundo destes personagens é dividido em duas grandes metades. De um lado está a Faccia Incógnita, território oculto habitado por criaturas míticas e forças desconhecidas. Do outro, o Atlas Cianus, o lado azul onde vivem os humanos. Separados por uma fronteira cercada de lendas e medo, poucos ousam atravessar para o lado obscuro, e ninguém jamais retornou de lá.\n\nA duologia Robô de Madeira acompanha uma expedição rumo ao lado oculto, liderada por um capitão consumido pela vingança e por um misterioso autômato. Juntos, eles partem para matar Leviatã, a mais nefasta das bestas bíblicas.\n\nO autômato foi construído por Sacaglione, antigo amigo do capitão, morto pelo Leviatã. Agora, a máquina permanece como a última lembrança \"viva\" daquele que perdeu a vida para o demônio oceânico.\n\nEm uma narrativa repleta de simbolismo, mistério e múltiplas camadas, acompanhe a tripulação do navio Lagosta Negra em uma jornada rumo ao impossível.",
  excerpt:
    "Neste primeiro volume, você será apresentado a uma sombria jornada de navegação rumo aos territórios proibidos da Faccia Incógnita, onde uma tripulação marcada pela perda e pela obsessão atravessa mares desconhecidos em busca da lendária criatura Leviatã.\n\nO livro em capa dura foi desenvolvido para remeter visualmente a um antigo artefato náutico. A capa combina relevos, hot stamp e aplicações de verniz que simulam madeira entalhada, enquanto a lombada em tecido, no formato meia casaca, recebe acabamento serigráfico. O projeto gráfico busca transformar o objeto físico do livro em uma extensão da atmosfera da narrativa.\n\nA edição também utiliza mais de três tipos de papel nas páginas, além de aplicações de tinta dourada.",
  coverAlt: "Capa do livro Robô de Madeira: Atlas Cianus, de Gustavo Ravaglio",
  coverTone: "navy",
  coverVideo: {
    src: "/videos/livros/robo-de-madeira-atlas-cianus.mp4",
    // Mesmo ajuste de enquadramento de `os-contos-do-planta-1` — ver nota lá.
    scale: 1.39,
    back: {
      src: "/videos/livros/verso/robo-de-madeira-atlas-cianus.mp4",
    },
  },
  videoBannerSrc: "/videos/faixas/robo-de-madeira-atlas-cianus-v2.mp4",
  gallery: [
    { src: "/images/galeria/robo-de-madeira-atlas-cianus/01.jpg", alt: "Detalhe da capa do Robô de Madeira, com o autômato entalhado em relevo dourado" },
    { src: "/images/galeria/robo-de-madeira-atlas-cianus/02.jpg", alt: "Capa do Robô de Madeira aberta em ângulo, mostrando o acabamento dourado e a contracapa" },
    { src: "/images/galeria/robo-de-madeira-atlas-cianus/03.jpg", alt: "Miolo do Robô de Madeira aberto em uma página de quadrinhos, com uma cena de tempestade no mar" },
    { src: "/images/galeria/robo-de-madeira-atlas-cianus/04.jpg", alt: "Página de guarda ilustrada do Robô de Madeira, ao lado da capa fechada" },
    { src: "/images/galeria/robo-de-madeira-atlas-cianus/05.jpg", alt: "Lombada em tecido do Robô de Madeira com o título gravado" },
  ],
  // Fundo do mar da Faccia Incógnita: rolando a página, o leitor desce até o
  // leito — os corais e as pedras do primeiro plano descem e saem pela base,
  // enquanto a estrela-do-mar sobe pela coluna d'água. Mesma gramática dos
  // livros de O Planta (ver nota em `um-bipede-entre-plantas`): o sinal do
  // `shift` é preso à borda do `origin`, e camada mais à frente leva
  // deslocamento e zoom maiores. A estrela e a lagosta são recortes soltos
  // no meio da cena, sem borda a que se prender — ficam em `center`.
  parallax: [
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus/2-corais.png",
      shift: 30,
      shiftX: -8,
      zoom: 0.06,
      origin: "bottom",
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus/3-estrela.png",
      shift: -34,
      shiftX: 10,
      zoom: 0.08,
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus/4-lagosta.png",
      shift: 54,
      shiftX: -6,
      zoom: 0.14,
    },
    {
      src: "/images/parallax/robo-de-madeira-atlas-cianus/5-pedras.png",
      shift: 76,
      shiftX: 10,
      zoom: 0.18,
      origin: "bottom",
    },
  ],
  specs: {
    pages: 188,
    isbn: "978-6500212501",
    format: "Capa dura, lombada de tecido",
    dimensions: "26,7 cm • 18,7 cm • 2,5 cm",
    weight: "1010 g",
    language: "Português (Brasil)",
    edition: "1a. edição",
    publishedAt: "2022-06-01",
  },
  price: { amount: 19590, currency: "BRL" },
  originalPrice: { amount: 23090, currency: "BRL" },
  freeShipping: true,
  wixProductId: "0d1a13af-c4c7-4865-ad37-65ad9e0b995f",
  status: "disponivel",
  featuredCardImage: {
    src: "/images/livros/home/robo-de-madeira-atlas-cianus.png",
    alt: "Capa do livro Robô de Madeira: Atlas Cianus, de Gustavo Ravaglio",
  },
  upsell: signedSketchUpsell({
    bookName: "Robô de Madeira: Atlas Cianus",
    wixProductId: "d631c2cd-78a3-4157-be04-94238d47bb7c",
  }),
} satisfies BookInput;
