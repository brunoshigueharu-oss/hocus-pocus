import type { BookInput } from "../schemas";
import { ALCATENA_E_MAZZITELLI } from "./shared";

export const yanayag = {
  slug: "yanayag",
  title: "Yanayag",
  subtitle: "No Reino dos Bruxos",
  // Por enquanto o título só deve aparecer na campanha de lançamento
  // (/campanhas) — a página do livro segue no ar para links diretos, mas
  // some do grid geral do catálogo até a campanha decidir o contrário.
  visibility: "unlisted",
  status: "pre-venda",
  universeSlug: "yanayag",
  author: ALCATENA_E_MAZZITELLI,
  synopsis:
    "Em um mundo dominado por castas de feiticeiros renegados e ordens secretas, uma vingança ritualística altera para sempre o destino de um jovem: ao ser rejeitado por uma princesa, um influente bruxo lança 19 maldições mortais sobre seu filho, o jovem Yanayag. Para sobreviver e romper esse fardo terrível, Yanayag é forçado a cruzar territórios hostis e enfrentar, um a um, os 19 mestres das artes sombrias que sustentam seu suplício.",
  excerpt:
    "Yanayag não é uma fantasia medieval convencional: não espere apenas castelos, cavaleiros e dragões. Aqui, a imaginação pode assumir qualquer forma: bruxos e confrarias misteriosas, seres de aparência impossível, criaturas grotescas, entidades sobrenaturais e povos estranhos habitam um mundo influenciado pelo universo fantástico de Lord Dunsany, com ecos de Clark Ashton Smith e do primeiro H. P. Lovecraft.\n\nÉ a primeira colaboração de Enrique Alcatena e Eduardo Mazzitelli publicada pela Hocus Pocus, e inaugura um universo autoral independente do restante do catálogo.",
  coverAlt:
    "Capa do Sol de Yanayag: o bruxo sentado no cubo de símbolos diante de um sol dourado",
  coverTone: "forest",
  coverVideo: {
    src: "/videos/livros/yanayag.mp4",
    // Mesmo ajuste de enquadramento de `os-contos-do-planta-1` — ver nota lá.
    scale: 1.4,
    // Capa dupla: "SOLAR e ECLIPSE", como anuncia a faixa da home. O verso
    // não é contracapa de praxe (sem código de barras, sem texto de orelha) —
    // é a segunda capa, a mesma cena com a lua em eclipse. Por isso o render
    // do verso vem sem espelhar o livro, ao contrário dos outros títulos:
    // as duas faces são frente.
    //
    // O fornecedor rendeu as frentes e os versos em passadas separadas
    // (`Hocus Pocus Arquivos/Videos Render` e `BACK livros`), cada uma com
    // sua câmera — então os dois campos abaixo existem para devolver o verso
    // ao enquadramento da frente. Medido na caixa do livro nos 200 frames dos
    // dois vídeos, não em um frame só (a silhueta muda de tamanho durante o
    // giro):
    //
    // - tamanho: o verso sai com 0,956 da altura e 0,957 da largura da
    //   frente, uniforme ao longo de todo o giro. O `coverVideo.back.scale` é o
    //   inverso disso (1 / 0,956).
    // - altura: o livro fica 0,58% da altura do quadro mais baixo no verso.
    //   Sozinho seria invisível, mas o `coverVideo.scale: 1.4` acima amplia
    //   também esse desencontro, e na tela viram ~4 px de salto no meio da
    //   troca.
    // - sentido do giro: como as duas faces são capa, o fornecedor espelhou a
    //   cena para render o verso, e lá o livro balança para o lado contrário
    //   ao da frente. Casadas no mesmo instante do loop, as duas faces
    //   giravam uma contra a outra e virar a capa parecia um vai e vem. Meia
    //   volta de defasagem (`coverVideo.back.phase: 0.5`) resolve porque o balanço é
    //   simétrico: medido pelo ângulo com sinal em cada frame, o casamento
    //   sai de -0,997 (exatamente oposto) para +0,977.
    back: {
      src: "/videos/livros/verso/yanayag.mp4",
      scale: 1.046,
      offsetY: -0.58,
      phase: 0.5,
    },
  },
  videoBannerSrc: "/videos/faixas/yanayag-v3.mp4",
  videoBannerNightSrc: "/videos/faixas/yanayag-noite-v2.mp4",
  gallery: [
    { src: "/images/galeria/yanayag/01.jpg", alt: "Página de abertura do Capítulo 2 de Yanayag" },
    { src: "/images/galeria/yanayag/02.jpg", alt: "Página do Capítulo 12 de Yanayag" },
    { src: "/images/galeria/yanayag/03.jpg", alt: "Página de abertura do Capítulo 14 de Yanayag" },
    { src: "/images/galeria/yanayag/04.jpg", alt: "Página da história Los Asesinos del Círculo del Fuego Negro, do universo de Yanayag" },
    { src: "/images/galeria/yanayag/05.jpg", alt: "Página da história Los Asesinos del Círculo del Fuego Negro, do universo de Yanayag" },
    { src: "/images/galeria/yanayag/06.jpg", alt: "Página da história Los Asesinos del Círculo del Fuego Negro, do universo de Yanayag" },
    { src: "/images/galeria/yanayag/07.jpg", alt: "Página da história Los Asesinos del Círculo del Fuego Negro, do universo de Yanayag" },
  ],
  // Astrolábio suspenso sobre a névoa: a lua ao fundo quase não se move, o
  // arco de raízes no meio cresce a partir do centro (esconde o corte reto
  // dos dois lados), o medalhão central paira livre, e o anel externo
  // (lateral + topo) é a camada mais à frente — o de topo sai por cima,
  // ancorado onde é cortado.
  parallax: [
    {
      src: "/images/parallax/yanayag/1-fundo.png",
      shift: 10,
      zoom: 0.05,
    },
    {
      src: "/images/parallax/yanayag/2-raizes.png",
      shift: 14,
      zoom: 0.08,
    },
    {
      src: "/images/parallax/yanayag/3-astrolabio.png",
      shift: -20,
      zoom: 0.14,
    },
    {
      src: "/images/parallax/yanayag/4-anel-lateral.png",
      shift: 8,
      shiftX: 10,
      zoom: 0.18,
    },
    {
      src: "/images/parallax/yanayag/5-anel-topo.png",
      shift: -32,
      zoom: 0.24,
      origin: "top",
    },
  ],
  // Ficha da editora ("Yanayag dados tecnicos", 2026-11-29). O resto daquele
  // documento é sobra do modelo de "Os Contos do Planta, Vol. 1" e não se
  // aplica a este título. Sem peso: a ficha não informa.
  specs: {
    pages: 276,
    isbn: "978-6502472279",
    format: "Flexibound, capa metalizada com acabamentos em verniz",
    dimensions: "25 cm • 19,5 cm",
    illustrations: "Enrique Alcatena",
    language: "Português (Brasil)",
    edition: "1ª edição",
    publishedAt: "2026-10-01",
  },
  // Edição regular, a Capa do Sol. A Capa da Lua tem preço próprio, em
  // `yanayag-noite.ts`. O valor cobrado é o do produto na Wix: mudou aqui,
  // mudar lá.
  price: { amount: 14590, currency: "BRL" },
  originalPrice: { amount: 16590, currency: "BRL" },
  freeShipping: true,
  wixProductId: "ffc30d80-98ba-48f3-a646-bafd59954633",
} satisfies BookInput;
