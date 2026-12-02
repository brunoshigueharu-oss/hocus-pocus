import type { BookInput } from "../schemas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const umBipedeEntrePlantas = {
  // Edição canônica em português — esgotada. A edição em inglês
  // (`mr-plant-a-biped-among-plants`, à venda) ocupa agora o lugar de
  // destaque no catálogo que era desta; ver nota no início do array.
  slug: "um-bipede-entre-plantas",
  title: "Um Bípede Entre Plantas",
  subtitle: "Graphic Novel, Vol. 1",
  universeSlug: "necroplanta",
  author: GUSTAVO,
  synopsis:
    "Nesta edição canônica, acompanhamos Planta desde seu nascimento até o início de sua maior aventura. Durante um experimento, Planta acaba sendo lançado para fora de sua própria realidade e cai em uma espécie de \"fresta\" entre mundos, um \"não lugar\" formado por corredores infinitesimais que conectam diferentes dimensões. É nesse labirinto impossível que vive o solitário Arruard, uma raposa violinista que carrega consigo uma misteriosa caixa de chaves mágicas, cada uma capaz de abrir passagem para diferentes dimensões. Uma ameaça silenciosa, muito maior e mais antiga do que eles poderiam imaginar, começa a cercá-los enquanto Planta e Arruard atravessam dimensões desconhecidas em uma longa jornada de volta para casa, enfrentando mundos cada vez mais estranhos, perigosos e imprevisíveis.",
  excerpt:
    "Aqui, o leitor encontra a edição canônica do personagem Planta, dando início à coleção Graphic Novel, responsável por desenvolver a grande saga principal deste universo. Este é o primeiro volume de uma série mais ampla.\n\nLivro finalista em duas categorias do Prêmio Jabuti, a mais importante premiação literária do Brasil.\n\nNesta edição, a capa foi produzida com papel italiano e ornamentada com ilustrações metálicas em cobre, aplicadas em hot stamp e estendidas também para a contra capa, criando um acabamento marcado por detalhes, brilho e textura.\n\nO livro também conta com acabamentos especiais além da capa, incluindo aplicações de tinta dourada nas páginas internas e trechos impressos em papel vegetal, ampliando as possibilidades visuais e materiais da leitura.",
  awardBadge: {
    src: "/images/livros/um-bipede-entre-plantas/selo-jabuti.png",
    alt: "Selo de Livro Finalista do Prêmio Jabuti",
  },
  coverAlt: "Capa do livro Um Bípede Entre Plantas, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/um-bipede-entre-plantas.mp4",
    back: {
      src: "/videos/livros/verso/um-bipede-entre-plantas.mp4",
    },
  },
  videoBannerSrc: "/videos/faixas/um-bipede-entre-plantas-v2.mp4",
  gallery: [
    {
      src: "/images/galeria/um-bipede-entre-plantas/01.jpg",
      alt: "Página do miolo de Um Bípede Entre Plantas, mostrando a fachada de uma casa vitoriana à noite",
    },
    { src: "/images/galeria/um-bipede-entre-plantas/02.jpg", alt: "Página do miolo de Um Bípede Entre Plantas" },
    {
      src: "/images/galeria/um-bipede-entre-plantas/03.jpg",
      alt: "Página do miolo de Um Bípede Entre Plantas, mostrando o interior de uma sala iluminada por velas",
    },
    { src: "/images/galeria/um-bipede-entre-plantas/04.jpg", alt: "Página do miolo de Um Bípede Entre Plantas" },
    { src: "/images/galeria/um-bipede-entre-plantas/05.jpg", alt: "Página do miolo de Um Bípede Entre Plantas" },
  ],
  // Câmera atravessando a mata: rolando a página, as copas sobem pelo topo
  // e os arbustos descem pela base — a vegetação se abre em torno do
  // leitor, cada camada mais à frente com deslocamento e zoom maiores.
  // Os sinais não são livres: cada recorte só pode sair pela borda em que
  // está ancorado (copa negativa, arbusto positivo). Na direção contrária
  // ele se descola da borda e aparece o corte reto da arte.
  parallax: [
    {
      src: "/images/parallax/um-bipede-entre-plantas/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/um-bipede-entre-plantas/2-arbusto-fundo.png",
      shift: 28,
      shiftX: -8,
      zoom: 0.06,
      origin: "bottom",
    },
    {
      src: "/images/parallax/um-bipede-entre-plantas/3-arbusto-frente.png",
      shift: 62,
      shiftX: 10,
      zoom: 0.14,
      origin: "bottom",
    },
    {
      src: "/images/parallax/um-bipede-entre-plantas/4-copa-fundo.png",
      shift: -40,
      shiftX: 8,
      zoom: 0.08,
      origin: "top",
    },
    {
      src: "/images/parallax/um-bipede-entre-plantas/5-copa-frente.png",
      shift: -78,
      shiftX: -10,
      zoom: 0.2,
      origin: "top",
    },
  ],
  specs: {
    pages: 178,
    isbn: "978-8591748433",
    format: "Capa dura",
    dimensions: "28,7 cm • 20,4 cm • 1,9 cm",
    language: "Português (Brasil)",
    edition: "1a. edição",
    publishedAt: "2017-11-01",
  },
  price: { amount: 16999, currency: "BRL" },
  status: "esgotado",
  // Título esgotado e sem produto na Wix: o extra fica como "Em breve".
  upsell: signedSketchUpsell({
    bookName: "O Planta: Um bípede entre plantas",
    title: "Exemplar de O Planta autografado pelo autor e sketch personalizado!",
  }),
} satisfies BookInput;
