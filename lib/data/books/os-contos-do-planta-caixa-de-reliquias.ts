import type { BookInput } from "../schemas";
import { osContosDoPlanta2 } from "./os-contos-do-planta-2";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const osContosDoPlantaCaixaDeReliquias = {
  slug: "os-contos-do-planta-caixa-de-reliquias",
  title: "Os Contos do Planta: Caixa de Relíquias",
  universeSlug: "necroplanta",
  author: GUSTAVO,
  // A caixa acompanha Contos do Planta 2, então a história é a mesma do
  // volume — texto igual ao de `os-contos-do-planta-2`, como na ficha da
  // editora.
  synopsis: osContosDoPlanta2.synopsis,
  excerpt:
    "A Caixa de Relíquias dos Contos do Planta foi projetada não apenas para armazenar sua coleção, mas também para ampliar a experiência do leitor com o universo da obra por meio de itens interativos, gráficos e narrativos que se conectam diretamente à história e aos personagens.\n\nVeja abaixo os itens que você encontra na caixa:\n\nCaixa: fechamento magnético, acabamento em capa dura, aplicação de tinta dourada, relevos na arte e ornamentos em verniz localizado. A lombada em tecido recebe impressão serigráfica, enquanto toda a caixa é ornamentada interna e externamente.\n\nContos do Planta 2: nesta edição ocorre a aparição de um dos grandes vilões da série: Necroplanta. Livro com 88 páginas, capa e contra capa inteiramente holográfica repletas de cenas animadas, profundidade visual e efeitos tridimensionais que transformam o livro em uma experiência interativa.\n\nJornal: no início de Contos do Planta 2, Dr. Mantis lê uma matéria sobre o assalto ao museu, acontecimento que dá início à narrativa do livro. Este item reproduz integralmente o jornal do universo de Planta. O Noticiarista Oculto é um jornal alternativo e enigmático, cujo editor permanece desconhecido. Apesar de seu tom sensacionalista, é um dos poucos veículos que realmente relata a verdade.\n\nTabuleiro: este misterioso tabuleiro apresenta uma interação gráfica entre diversos personagens do universo de Planta. No verso, o leitor encontra um mapa de Curytiba na década de 1930, indicando a localização da casa de Dr. Mantis, Planta e Lupus Fausto.\n\nCards e Postais: a caixa acompanha dois postais com ilustrações inéditas e dois cards dourados em formato de cartas de tarô: um de Planta e outro de Necroplanta.",
  coverAlt: "Capa da Caixa de Relíquias de Os Contos do Planta, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/os-contos-do-planta-caixa-de-reliquias.mp4",
    // Mesmo ajuste de enquadramento dos outros livros — ver nota em
    // `os-contos-do-planta-1`.
    scale: 0.98,
  },
  videoBannerSrc: "/videos/faixas/os-contos-do-planta-caixa-de-reliquias-v2.mp4",
  gallery: [
    { src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/01.jpg", alt: "Caixa de Relíquias aberta, com o jornal O Noticiarista Oculto e o tabuleiro" },
    { src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/02.jpg", alt: "Verso do tabuleiro da Caixa de Relíquias, com o mapa de Curytiba em 1930" },
    { src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/03.jpg", alt: "Itens colecionáveis da Caixa de Relíquias de Os Contos do Planta" },
    { src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/04.jpg", alt: "Página 6 do miolo de Os Contos do Planta, Vol. 2, incluído na caixa" },
    { src: "/images/galeria/os-contos-do-planta-caixa-de-reliquias/05.jpg", alt: "Página 13 do miolo de Os Contos do Planta, Vol. 2, incluído na caixa" },
  ],
  // Jardim de esculturas: mesma gramática dos outros livros (ver nota em
  // `um-bipede-entre-plantas`) — o sinal do `shift` é preso à borda do
  // `origin`. A folhagem e o Planta da frente descem e saem pela base;
  // o Planta do martelo e a folha são recortes soltos no meio da cena, sem
  // borda a que se prender, e sobem em `center`. Dr. Mantis e Fausto
  // encostam nas duas bordas horizontais: descem pouco e contam com o
  // `zoom` ancorado na base, que os estica para cima e mantém o recorte
  // colado no topo o percurso inteiro.
  parallax: [
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/2-planta-martelo.png",
      shift: -30,
      shiftX: 8,
      zoom: 0.06,
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/3-folha.png",
      shift: -44,
      shiftX: -10,
      zoom: 0.08,
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/4-mantis-dourado.png",
      shift: 24,
      shiftX: 8,
      zoom: 0.12,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/5-fausto-dourado.png",
      shift: 30,
      shiftX: -8,
      zoom: 0.14,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/6-folhagem.png",
      shift: 56,
      shiftX: 10,
      zoom: 0.16,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-caixa-de-reliquias/7-planta-frente.png",
      shift: 78,
      shiftX: -10,
      zoom: 0.2,
      origin: "bottom",
    },
  ],
  // No mobile o recorte central parte Fausto e o Dr. Mantis, cada um numa
  // borda; ancorado à direita, o Planta do martelo e o Mantis entram inteiros.
  parallaxMobileAnchor: "right",
  specs: {
    pages: 88,
    // Mesmo ISBN de `os-contos-do-planta-2`, como veio na ficha da editora:
    // o registro é do livro que acompanha a caixa.
    isbn: "978-6500762990",
    format:
      "Caixa: capa dura, lombada de tecido. Livro: capa holográfica plástica.",
    dimensions: "31,9 cm • 24,5 cm • 8,8 cm",
    weight: "1042 g",
    language: "Português (Brasil)",
    edition: "1a. edição",
    publishedAt: "2023-08-01",
  },
  boxContents: {
    // TODO: religar quando o vídeo da caixa abrindo estiver pronto.
    items: [
      {
        // Reaproveita o vídeo de capa do volume avulso: é o mesmo livro
        // que acompanha a caixa (ver nota no topo deste registro).
        videoSrc: "/videos/livros/os-contos-do-planta-2.mp4",
        label: "Contos do Planta 2",
      },
      {
        videoSrc:
          "/videos/livros/os-contos-do-planta-caixa-de-reliquias/item-4.mp4",
        label: "Jornal",
      },
      {
        videoSrc:
          "/videos/livros/os-contos-do-planta-caixa-de-reliquias/item-1.mp4",
        label: "Tabuleiro",
      },
      {
        videoSrc:
          "/videos/livros/os-contos-do-planta-caixa-de-reliquias/item-2.mp4",
        label: "Postais",
      },
      {
        videoSrc:
          "/videos/livros/os-contos-do-planta-caixa-de-reliquias/item-3.mp4",
        label: "Cards",
      },
    ],
  },
  price: { amount: 36990, currency: "BRL" },
  originalPrice: { amount: 41090, currency: "BRL" },
  freeShipping: true,
  wixProductId: "31186e71-4a54-4e84-b244-0b66f0f51975",
  status: "disponivel",
  featuredCardImage: {
    src: "/images/livros/home/os-contos-do-planta-caixa-de-reliquias.png",
    alt: "Capa da Caixa de Relíquias de Os Contos do Planta, de Gustavo Ravaglio",
  },
  // O exemplar autografado é o Vol. 2 que vem na caixa: mesmo produto do extra dele.
  upsell: signedSketchUpsell({
    bookName: "Os Contos do Planta 2",
    title: "Os Contos do Planta, Vol. 2 + Assinatura + Sketch",
    wixProductId: "0d699b39-7701-493f-b97a-6696747e3d15",
  }),
} satisfies BookInput;
