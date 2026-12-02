import type { BookInput } from "../schemas";
import { GUSTAVO, signedSketchUpsell } from "./shared";

export const necroplanta = {
  slug: "necroplanta",
  title: "Necroplanta",
  universeSlug: "necroplanta",
  author: GUSTAVO,
  synopsis:
    "Os projetos do Dr. Mantis para a construção do corpo do Planta foram roubados.\n\nPlanta, Fausto, o cachorro mago, Dr. Mantis, cientista criador do protagonista, e os demais integrantes do grupo se envolvem em uma investigação que revelará o passado sombrio do cientista. A trama revisita momentos dolorosos de sua trajetória e traz à tona segredos que ele preferiria esquecer.\n\nEm uma narrativa envolvente, todos correm contra o tempo para solucionar o mistério enquanto são perseguidos pelo enigmático vilão Necroplanta.\n\nNesta edição, o universo de Planta é expandido de maneira significativa, aprofundando as relações entre os personagens e explorando ainda mais este rico universo narrativo.",
  excerpt:
    "O livro do Necroplanta é uma edição variante de Contos do Planta 2. O projeto gráfico e a colorização foram inteiramente refeitos para esta versão, concebida como a edição do vilão. Além disso, o livro traz páginas extras com detalhes inéditos da história, que não aparecem na edição original de Contos do Planta 2.\n\nA capa apresenta a aplicação de uma tecnologia inédita no universo dos quadrinhos: um material especial capaz de fixar diferentes texturas de dourado, do cromado ao fosco, criando uma composição visual e tátil com variações de brilho, relevo e acabamento.\n\nNos projetos editoriais de Gustavo Ravaglio, o conceito de joalheria é transportado para o design editorial, fazendo com que a capa seja pensada também como objeto material. Para viabilizar esta edição, foram necessários meses de negociações e testes com fornecedores no Oriente. O material precisou ser desenvolvido especificamente para o projeto, já que os fabricantes nunca haviam realizado esse tipo de aplicação em capas de livros, transformando a produção em um processo de pesquisa e experimentação técnica.\n\nO papel amarelado reforça a atmosfera vintage da narrativa e proporciona uma leitura mais confortável. Já a estrutura do livro permite remover as páginas internas da capa para facilitar o manuseio e reacoplá-las posteriormente.\n\nTiragem única e limitada. Todos os exemplares são numerados. Ao adquirir esta obra, você leva para sua coleção uma edição que não será republicada.",
  coverAlt: "Capa do livro Necroplanta, de Gustavo Ravaglio",
  coverTone: "garnet",
  coverVideo: {
    src: "/videos/livros/necroplanta.mp4",
    // Mesmo ajuste de enquadramento de `os-contos-do-planta-1` — ver nota lá.
    scale: 1.39,
    back: {
      src: "/videos/livros/verso/necroplanta-v2.mp4",
    },
  },
  videoBannerSrc: "/videos/faixas/necroplanta-v3.mp4",
  gallery: [
    { src: "/images/galeria/necroplanta/01.jpg", alt: "Página 10 do miolo de Necroplanta" },
    { src: "/images/galeria/necroplanta/02.jpg", alt: "Página 17 do miolo de Necroplanta" },
    { src: "/images/galeria/necroplanta/03.jpg", alt: "Página 22 do miolo de Necroplanta" },
    { src: "/images/galeria/necroplanta/04.jpg", alt: "Página 34 do miolo de Necroplanta" },
    { src: "/images/galeria/necroplanta/05.jpg", alt: "Página 91 do miolo de Necroplanta" },
  ],
  // Poção do Necroplanta: mesma gramática dos outros livros (ver nota em
  // `um-bipede-entre-plantas`) — o sinal do `shift` é preso à borda do
  // `origin`. O portal encosta no topo e sobe por lá; o núcleo é recorte
  // solto no meio da cena e acompanha o portal, um pouco mais rápido, como
  // se emergisse do vaso. Os fragmentos flutuantes tocam as duas bordas
  // horizontais ao mesmo tempo: qualquer `shift` descolaria metade deles de
  // uma das bordas, então só o `zoom` os anima — ele sempre amplia e abre o
  // anel para fora da moldura.
  parallax: [
    {
      src: "/images/parallax/necroplanta/1-fundo.png",
      shift: 16,
      zoom: 0.1,
    },
    {
      src: "/images/parallax/necroplanta/2-fragmentos.png",
      shift: 0,
      zoom: 0.14,
    },
    {
      src: "/images/parallax/necroplanta/3-portal.png",
      shift: -30,
      shiftX: 6,
      zoom: 0.08,
      origin: "top",
    },
    {
      src: "/images/parallax/necroplanta/4-nucleo.png",
      shift: -38,
      shiftX: 6,
      zoom: 0.12,
    },
  ],
  specs: {
    pages: 96,
    isbn: "978-6501222516",
    format: "Capa Plástica Dourada",
    dimensions: "27,5 cm • 20,5 cm • 0,8 cm",
    weight: "300 g",
    language: "Português (Brasil)",
    edition: "1a. Edição, Tiragem Única Numerada",
    publishedAt: "2024-10-01",
  },
  // PLACEHOLDER: preço não veio na ficha da editora — mantido o valor já
  // cadastrado até a confirmação.
  price: { amount: 16999, currency: "BRL" },
  wixProductId: "4ffede71-97be-4b6f-b434-57acb965c09e",
  status: "disponivel",
  compareEdition: {
    baseBookSlug: "os-contos-do-planta-2",
    headline: "Tiragem Única e Limitada.",
    description:
      "Todos os exemplares são numerados. Ao adquirir esta obra, você leva para sua coleção uma edição, que não será republicada.",
    basePageSrc: "/images/comparacao/os-contos-do-planta-2.jpg",
    pageSrc: "/images/comparacao/necroplanta.jpg",
  },
  upsell: signedSketchUpsell({
    bookName: "Necroplanta",
    wixProductId: "a3c8527f-982a-4111-aadc-82310d0f710a",
  }),
} satisfies BookInput;
