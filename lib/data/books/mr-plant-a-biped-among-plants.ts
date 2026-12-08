import type { BookInput } from "../schemas";
import { umBipedeEntrePlantas } from "./um-bipede-entre-plantas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const mrPlantABipedAmongPlants = {
  // Edição em inglês de `um-bipede-entre-plantas` (ficha em
  // "Graphic Novel - Plant_EN version.DOCX"): mesma sinopse e mesma arte de
  // universo/parallax da edição canônica em português — só ficha técnica e
  // vídeo de capa mudam, refletindo a impressão em inglês. O texto da
  // página em si continua em português, como no resto do site — só o
  // idioma real do livro impresso (título, `specs.language` etc.) reflete
  // a edição em inglês. À venda, por isso ocupa o lugar de destaque no
  // catálogo que era da edição em português (agora esgotada — ver bloco no
  // fim do array).
  slug: "mr-plant-a-biped-among-plants",
  title: "Mr. Plant: A Biped Among Plants",
  subtitle: "Graphic Novel, Vol. 1",
  universeSlug: "necroplanta",
  editionOf: "um-bipede-entre-plantas",
  languageFlag: "us",
  author: GUSTAVO,
  synopsis: umBipedeEntrePlantas.synopsis,
  excerpt:
    "Aqui, o leitor encontra a edição canônica do personagem Planta, dando início à coleção Graphic Novel, responsável por desenvolver a grande saga principal deste universo. Este é o primeiro volume de uma série mais ampla.\n\nLivro finalista em duas categorias do Prêmio Jabuti, a mais importante premiação literária do Brasil.\n\nNesta edição, a capa foi produzida com papel italiano e ornamentada com ilustrações metálicas em cobre, aplicadas em hot stamp e estendidas também para a contra capa, criando um acabamento marcado por detalhes, brilho e textura.\n\nEsta edição foi publicada em Nova York e é inteiramente em inglês. A tradução é assinada por Adriano Scandolara, profissional que já trabalhou com grandes editoras do mercado. O texto foi supervisionado diretamente pelo autor para preservar o tom, o ritmo e a personalidade da escrita original. Os quadrinhos também oferecem uma das formas mais envolventes e naturais de praticar e manter contato com outro idioma.\n\nO livro também conta com acabamentos especiais além da capa, incluindo aplicações de tinta dourada nas páginas internas e trechos impressos em papel vegetal, ampliando as possibilidades visuais e materiais da leitura.",
  awardBadge: {
    src: "/images/livros/um-bipede-entre-plantas/selo-jabuti.png",
    alt: "Selo de Livro Finalista do Prêmio Jabuti",
  },
  coverAlt:
    "Capa do livro Mr. Plant: A Biped Among Plants, edição em inglês, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/mr-plant-a-biped-among-plants.mp4",
    back: {
      src: "/videos/livros/verso/mr-plant-a-biped-among-plants.mp4",
    },
  },
  // Sem faixa própria enviada para a edição em inglês — reaproveita a faixa
  // já existente da edição em português (cena genérica, sem texto).
  videoBannerSrc: "/videos/faixas/um-bipede-entre-plantas-v2.mp4",
  // Mesmas fotos de "outras visões" da edição em português — o miolo
  // fotografado é o mesmo, só a capa impressa muda (inglês x português).
  gallery: [
    {
      src: "/images/galeria/um-bipede-entre-plantas/01.jpg",
      alt: "Página do miolo de Mr. Plant: A Biped Among Plants, mostrando a fachada de uma casa vitoriana à noite",
    },
    { src: "/images/galeria/um-bipede-entre-plantas/02.jpg", alt: "Página do miolo de Mr. Plant: A Biped Among Plants" },
    {
      src: "/images/galeria/um-bipede-entre-plantas/03.jpg",
      alt: "Página do miolo de Mr. Plant: A Biped Among Plants, mostrando o interior de uma sala iluminada por velas",
    },
    { src: "/images/galeria/um-bipede-entre-plantas/04.jpg", alt: "Página do miolo de Mr. Plant: A Biped Among Plants" },
    { src: "/images/galeria/um-bipede-entre-plantas/05.jpg", alt: "Página do miolo de Mr. Plant: A Biped Among Plants" },
  ],
  // Mesma arte de parallax da edição em português — ver nota de gramática de
  // shift/origin no bloco `um-bipede-entre-plantas`, no fim deste array.
  parallax: umBipedeEntrePlantas.parallax,
  specs: {
    pages: 178,
    isbn: "978-8591748440",
    format: "Capa dura",
    dimensions: "28,7 cm • 20,4 cm • 1,9 cm",
    weight: "980 g",
    language: "Inglês",
    edition: "1a. edição",
    publishedAt: "2019-11-01",
  },
  price: { amount: 18990, currency: "BRL" },
  originalPrice: { amount: 19090, currency: "BRL" },
  freeShipping: true,
  wixProductId: "d8562fa9-53ef-44ac-97ec-6babc709fc4d",
  status: "disponivel",
  upsell: signedSketchUpsell({
    bookName: "Mr. Plant: A Biped Among Plants",
    wixProductId: "3f357925-05a5-4762-b767-d63059595610",
  }),
} satisfies BookInput;
