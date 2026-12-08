import type { BookInput } from "../schemas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const osContosDoPlanta2 = {
  slug: "os-contos-do-planta-2",
  title: "Os Contos do Planta, Vol. 2",
  universeSlug: "necroplanta",
  author: GUSTAVO,
  synopsis:
    "Os projetos do Dr. Mantis para a construção do corpo do Planta foram roubados.\n\nPlanta, Fausto, o cachorro mago, Dr. Mantis, cientista criador do protagonista, e os demais integrantes do grupo se envolvem em uma investigação que revelará o passado sombrio do cientista. A trama revisita momentos dolorosos de sua trajetória e traz à tona segredos que ele preferiria esquecer.\n\nEm uma narrativa envolvente, todos correm contra o tempo para solucionar o mistério enquanto são perseguidos pelo enigmático vilão Necroplanta.",
  excerpt:
    "Na segunda edição da coleção Contos do Planta, o universo da série se expande ainda mais, aprofundando as relações entre os personagens, apresentando novos mistérios e revelando detalhes inéditos deste universo narrativo. A edição também marca a primeira aparição do icônico vilão Necroplanta.\n\nCom mais do que o dobro de páginas de Contos do Planta 1, esta edição também amplia a proposta gráfica da coleção. A nova capa tridimensional passou por um extenso processo de design e desenvolvimento técnico, permitindo evoluir ainda mais a tecnologia utilizada nas aplicações holográficas. O resultado é uma capa e contra capa repletas de cenas animadas, profundidade visual e efeitos tridimensionais que transformam o livro em uma experiência interativa.\n\nA história foi inteiramente desenhada a lápis e colorizada com uma estética inspirada em lápis de cor, criando uma arte orgânica, expressiva e agradável para leitores de diferentes idades.\n\nA estrutura da edição também foi pensada para proporcionar maior conforto durante a leitura: é possível remover as páginas internas da capa para facilitar o manuseio e reacoplá-las posteriormente.",
  coverAlt: "Capa do livro Os Contos do Planta, Volume 2, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/os-contos-do-planta-2.mp4",
    // Mesmo ajuste de enquadramento de `os-contos-do-planta-1` — ver nota lá.
    scale: 1.4,
    back: {
      src: "/videos/livros/verso/os-contos-do-planta-2.mp4",
      // O render do verso veio com a arte de ponta-cabeça; o vídeo foi girado
      // 180° no ffmpeg (hflip,vflip). O giro leva junto dois efeitos:
      // - o livro, que no render saía mais baixo que a frente (como no volume
      //   1), passou a sair mais alto — 155px de 1216 pelo centro do livro em
      //   8 frames, daí o offset positivo;
      // - o hflip espelha o balanço, e a meia volta de defasagem o recasa com
      //   a frente (mesmo caso do Yanayag, ver nota lá).
      offsetY: 12.8,
      phase: 0.5,
    },
  },
  videoBannerSrc: "/videos/faixas/os-contos-do-planta-2-v2.mp4",
  gallery: [
    { src: "/images/galeria/os-contos-do-planta-2/01.jpg", alt: "Página 6 do miolo de Os Contos do Planta, Vol. 2" },
    { src: "/images/galeria/os-contos-do-planta-2/02.jpg", alt: "Página 7 do miolo de Os Contos do Planta, Vol. 2" },
    { src: "/images/galeria/os-contos-do-planta-2/03.jpg", alt: "Página 13 do miolo de Os Contos do Planta, Vol. 2" },
    { src: "/images/galeria/os-contos-do-planta-2/04.jpg", alt: "Página 19 do miolo de Os Contos do Planta, Vol. 2" },
    { src: "/images/galeria/os-contos-do-planta-2/05.jpg", alt: "Página 28 do miolo de Os Contos do Planta, Vol. 2" },
  ],
  // Noite de tempestade: o fundo da cena sobe de leve, a colina da igreja e a
  // vegetação da base descem e saem por baixo, os galhos sobem e saem pelo
  // topo. Mesma gramática dos outros dois livros (ver nota em
  // `um-bipede-entre-plantas`): o sinal do `shift` é preso à borda do
  // `origin`. A chuva cobre a moldura inteira e é a única sem deslocamento —
  // qualquer `shift` a descolaria de uma das bordas, deixando uma faixa seca;
  // só o `zoom`, que sempre amplia, aproxima a cortina de água.
  parallax: [
    {
      src: "/images/parallax/os-contos-do-planta-2/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/os-contos-do-planta-2/2-colina-igreja.png",
      shift: 26,
      shiftX: -6,
      zoom: 0.06,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-2/3-galhos.png",
      shift: -52,
      shiftX: 8,
      zoom: 0.1,
      origin: "top",
    },
    {
      src: "/images/parallax/os-contos-do-planta-2/4-arbustos.png",
      shift: 48,
      shiftX: -10,
      zoom: 0.12,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-2/5-rochas.png",
      shift: 76,
      shiftX: 10,
      zoom: 0.18,
      origin: "bottom",
    },
    {
      src: "/images/parallax/os-contos-do-planta-2/6-chuva.png",
      shift: 0,
      zoom: 0.12,
    },
  ],
  // No mobile o recorte central corta a colina fora e sobra céu com chuva:
  // ancorado à esquerda, a igreja iluminada e o poste entram inteiros.
  parallaxMobileAnchor: "left",
  specs: {
    pages: 88,
    isbn: "978-6500762990",
    format: "Capa Holográfica Plástica",
    dimensions: "27,5 cm • 20,5 cm • 0,7 cm",
    weight: "294 g",
    language: "Português (Brasil)",
    edition: "1a. edição",
    publishedAt: "2023-08-01",
  },
  price: { amount: 14990, currency: "BRL" },
  originalPrice: { amount: 18090, currency: "BRL" },
  freeShipping: true,
  wixProductId: "8c934c49-de32-404a-abb2-63b2a3085b0e",
  status: "disponivel",
  featuredCardImage: {
    src: "/images/livros/home/os-contos-do-planta-2.png",
    alt: "Capa do livro Os Contos do Planta, Volume 2, de Gustavo Ravaglio",
  },
  upsell: signedSketchUpsell({
    bookName: "Os Contos do Planta 2",
    title: "Os Contos do Planta, Vol. 2 + Assinatura + Sketch",
    wixProductId: "0d699b39-7701-493f-b97a-6696747e3d15",
  }),
} satisfies BookInput;
