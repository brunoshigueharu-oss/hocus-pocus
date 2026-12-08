import type { BookInput } from "../schemas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const osContosDoPlanta1 = {
  slug: "os-contos-do-planta-1",
  title: "Os Contos do Planta, Vol. 1",
  universeSlug: "necroplanta",
  author: GUSTAVO,
  synopsis:
    "Mørkskov é a lendária e proibida Floresta Escura, um território onde mitologia, lendas e forças profanas se confundem entre as sombras. Temida pelos seres da floresta, sua existência atravessa gerações como um lugar do qual ninguém deveria se aproximar.\n\nQuando Biche-Biche, o cão impulsivo e inconsequente, entra na floresta atrás de sua bolinha e desaparece sem deixar rastros, Planta decide ignorar todos os avisos para resgatar o amigo.\n\nEm uma narrativa visualmente marcante, Gustavo Ravaglio conduz o leitor por um cenário carregado de simbolismo, mistério e fantasia, onde cada caminho esconde algo inquietante e nada é exatamente o que parece.",
  excerpt:
    "Esta edição marca o início da coleção Contos do Planta, apresentando a primeira aparição e a aventura inaugural do personagem Planta.\n\nLançada originalmente em 2015, a obra destacou-se por trazer uma capa integralmente produzida com efeitos holográficos. Além da capa, a quarta capa também recebeu aplicações especiais, com detalhes animados e tridimensionais que revelam novas formas e elementos conforme o livro é movimentado nas mãos do leitor.\n\nO projeto chamou a atenção do lendário desenhista de V de Vingança, David Lloyd, parceiro de Alan Moore, que fez grandes elogios à obra. Confira no vídeo.\n\nA história foi inteiramente desenhada a lápis e colorizada com estilo de lápis de cor, produzindo uma arte agradável e orgânica para todas as idades.\n\nNesta segunda edição revisada, o leitor encontrará uma excelente porta de entrada para o universo de Planta.",
  coverAlt: "Capa do livro Os Contos do Planta, Volume 1, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/os-contos-do-planta-1.mp4",
    // Render mostra o livro mais "afastado" no quadro que o de outros
    // títulos — compensa pra ficar do mesmo tamanho aparente na vitrine.
    scale: 1.4,
    back: {
      src: "/videos/livros/verso/os-contos-do-planta-1.mp4",
      // O render do verso saiu 138px (de 1216) mais baixo que o da frente;
      // com o scale acima isso cortava o pé do livro ao virar. Medido pela
      // borda do livro em 8 frames dos dois vídeos.
      offsetY: -11.3,
    },
  },
  videoBannerSrc: "/videos/faixas/os-contos-do-planta-1-v2.mp4",
  gallery: [
    { src: "/images/galeria/os-contos-do-planta-1/01.jpg", alt: "Página 5 do miolo de Os Contos do Planta, Vol. 1" },
    { src: "/images/galeria/os-contos-do-planta-1/02.jpg", alt: "Página 6 do miolo de Os Contos do Planta, Vol. 1" },
    { src: "/images/galeria/os-contos-do-planta-1/03.jpg", alt: "Página 8 do miolo de Os Contos do Planta, Vol. 1" },
    { src: "/images/galeria/os-contos-do-planta-1/04.jpg", alt: "Página 18 do miolo de Os Contos do Planta, Vol. 1" },
    { src: "/images/galeria/os-contos-do-planta-1/05.jpg", alt: "Página 21 do miolo de Os Contos do Planta, Vol. 1" },
  ],
  // Mesma gramática do parallax de `um-bipede-entre-plantas` (ver nota lá):
  // a folhagem da base desce e sai por baixo, o Planta sobe e sai pelo topo,
  // cada camada mais à frente com deslocamento e zoom maiores. O sinal do
  // `shift` é preso à borda do `origin` — invertê-lo descola o recorte e
  // expõe o corte reto da arte.
  parallax: [
    {
      src: "/images/parallax/os-contos-do-planta-1/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/os-contos-do-planta-1/2-galhos.png",
      shift: 34,
      shiftX: -8,
      zoom: 0.08,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-1/3-folhagem-frente.png",
      shift: 70,
      shiftX: 10,
      zoom: 0.16,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-1/4-planta.png",
      shift: -44,
      shiftX: -6,
      zoom: 0.12,
      origin: "top",
    },
  ],
  specs: {
    pages: 40,
    isbn: "978-6500858730",
    format: "Capa Holográfica Plástica",
    dimensions: "27,5 cm • 20,5 cm • 0,4 cm",
    weight: "200 g",
    language: "Português (Brasil)",
    edition: "Tiragem Única, 2a. edição",
    publishedAt: "2023-11-01",
  },
  price: { amount: 12990, currency: "BRL" },
  originalPrice: { amount: 16090, currency: "BRL" },
  freeShipping: true,
  wixProductId: "e80b58a4-d293-4446-9f8b-e87dc200c04e",
  status: "disponivel",
  featuredCardImage: {
    src: "/images/livros/home/os-contos-do-planta-1.png",
    alt: "Capa do livro Os Contos do Planta, Volume 1, de Gustavo Ravaglio",
  },
  upsell: signedSketchUpsell({
    bookName: "Os Contos do Planta 1",
    title: "Os Contos do Planta, Vol. 1 + Assinatura + Sketch",
    wixProductId: "e914c35c-5f31-4405-b171-7761452f8959",
  }),
} satisfies BookInput;
