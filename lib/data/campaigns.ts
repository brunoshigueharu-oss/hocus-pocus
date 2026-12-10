import { BOOKS_BY_SLUG } from "./books";
import { campaignSchema, type Campaign } from "./schemas";

/**
 * A campanha do site.
 *
 * Hocus Pocus roda uma campanha por vez — sem listagem, sem histórico
 * navegável — então este módulo guarda um registro único em vez de um array.
 * Trocar de campanha é editar os campos abaixo; não há slug de rota
 * envolvido, `/campanhas` sempre mostra este registro.
 *
 * Os textos são os do documento da editora ("YANAYAG - CATARSE", 2026-11-29),
 * com os títulos em caixa de frase e sem travessão, como no resto do site. Os
 * negritos, o nome da obra em caixa alta e as frases em destaque do documento
 * ficaram de fora de propósito: nenhuma página de livro tem ênfase no meio do
 * texto, e aqui ela caía em quase todo parágrafo. O `preview` de cada trecho diz
 * quantos blocos aparecem antes do "Leia mais".
 *
 * É pré-venda, não financiamento coletivo: o livro sai de qualquer jeito
 * (confirmado em 2026-12-01), e o Wix Payments não aceita crowdfunding. Por
 * isso a meta é de vendas, sem apoiadores, e o único ajuste no texto da editora
 * é "cada apoiador", que virou "cada leitor". Ao trazer texto novo, manter
 * assim — `campaigns.test.ts` confere.
 *
 * ATENÇÃO: sem prazo até a editora informar as datas. `startsAt` é só
 * preenchimento (o schema exige) e não aparece enquanto `endsAt` for `null`.
 */
const RAW_CAMPAIGN = {
  title: "Pré-venda: Yanayag",
  description:
    "Um jovem amaldiçoado por um bruxo poderoso precisa enfrentar, um a um, os 19 mestres das artes sombrias que sustentam seu suplício.",
  kind: "pre-venda",
  startsAt: "2026-11-01",
  endsAt: null,
  status: "ativa",
  tone: "forest",
  ctaLabel: "Reservar Capa Solar",
  editionName: "Capa Solar",
  bookSlug: "yanayag",
  banner: {
    kind: "video",
    // v3: o mesmo vídeo da v2 (18 MB), recomprimido — 5,9 MB no computador,
    // 5,2 MB em HEVC e 3 MB no celular, com o primeiro quadro como capa.
    src: "/videos/faixas/yanayag-v3.mp4",
    srcHevc: "/videos/faixas/yanayag-v3.hevc.mp4",
    srcMobile: "/videos/faixas/yanayag-v3-mobile.mp4",
    poster: "/videos/faixas/yanayag-v3-poster.jpg",
    alt: "Faixa animada do universo de Yanayag",
  },
  // Meta de vendas informada pela editora em 2026-11-29. A página soma as vendas
  // da loja direto dos pedidos (`_data-access/get-campaign.ts`) e acrescenta
  // `offline`, o que foi vendido fora do site. `raised` é só a reserva para
  // quando ela não consegue ler os pedidos (sem a chave WIX_ADMIN_API_KEY no
  // servidor, ou a Wix fora do ar).
  // 10/12/2026, pedido do usuário: R$ 1.400 vendidos fora do site, com as
  // vendas da loja somadas por cima. Na reserva, a loja entra com o que tinha
  // nesse dia: R$ 329,80 (pedidos 10002 e 10006, Capa Lunar; o 10004 foi
  // cancelado e reembolsado), total R$ 1.729,80. Nova venda fora do site:
  // somar em `offline` e em `raised`.
  funding: {
    goal: { amount: 2_100_000, currency: "BRL" },
    raised: { amount: 172_980, currency: "BRL" },
    offline: { amount: 140_000, currency: "BRL" },
  },
  opening: {
    heading: "Entre no Reino dos Bruxos. Atravesse os limites do mundo conhecido.",
    body: [
      "Existem histórias que nos levam para outros lugares.\nE existem histórias que criam mundos inteiros diante dos nossos olhos.",
      "Yanayag, de Enrique Alcatena e Eduardo Mazzitelli, pertence à segunda categoria.",
      "Prepare-se para atravessar terras desconhecidas, encontrar feiticeiros e criaturas extraordinárias, desvendar maldições, conhecer civilizações estranhas e mergulhar em uma fantasia tão exuberante quanto misteriosa.",
      "Aqui começa uma jornada por um universo onde a magia é uma força poderosa, os bruxos exercem influência sobre reinos inteiros e o fantástico se mistura ao estranho, ao grotesco e ao maravilhoso.",
      "No centro dessa aventura está Yanayag, um jovem que percorre um mundo povoado por personagens e seres que parecem ter saído de um sonho, ou de um pesadelo. Em sua jornada, ele encontrará ordens de feiticeiros, demônios familiares, reis, criaturas fantásticas, povos misteriosos, maldições e histórias ancestrais, enquanto atravessa territórios que parecem existir muito além das fronteiras da realidade que conhecemos.",
      "Mas Yanayag não é apenas uma aventura de fantasia.\nÉ uma viagem pelos \"mundos perdidos\" que sempre fascinaram Alcatena.",
    ],
    preview: 4,
  },
  synopsisHeading: "A trama: 19 maldições. 19 bruxos. Uma jornada incansável.",
  authors: {
    heading: "Um universo nascido da fantasia de dois mestres",
    body: [
      "Enrique Alcatena é um dos grandes nomes da história dos quadrinhos argentinos. Com uma carreira iniciada profissionalmente em 1975, seu trabalho atravessou fronteiras e gêneros, passando por editoras e mercados da Argentina, Itália, França, Reino Unido e Estados Unidos. Seu traço inconfundível deu vida a universos de fantasia, ficção científica e aventura, além de personagens como Batman, Superman, Conan, Predator e Judge Dredd.",
      // O documento diz "Alguns trabalhos mais recentes publicados no Brasil
      // temos: ..."; só a concordância foi ajustada.
      "Entre os trabalhos mais recentes publicados no Brasil estão A Fortaleza Móvel & O Mundo Subterrâneo (Pipoca e Nanquim), O Vampiro da Meia-Noite (Skript) e A Torre do Elefante (Pipoca e Nanquim).",
      "Mas é quando Alcatena tem liberdade para criar seus próprios mundos que sua arte alcança uma dimensão particularmente fascinante.\nE Yanayag é um dos grandes exemplos disso.",
      "Ao lado do roteirista Eduardo Mazzitelli, seu parceiro em algumas das mais importantes obras de fantasia de sua carreira, Alcatena constrói um universo que parece possuir uma história muito mais antiga e profunda do que aquela que encontramos nas páginas.",
      "A dupla já havia criado obras marcantes como Acero Líquido, Pesadillas, Shankar e outras narrativas fantásticas. Em Yanayag, eles retornam à chamada \"fantasia pura\", deixando de lado uma abordagem mais documental para mergulhar completamente na imaginação.",
      "O resultado é uma obra de fantasia heroica, estranha, misteriosa e profundamente imaginativa.",
    ],
    preview: 2,
    media: {
      kind: "image",
      src: "/images/campanha/yanayag/bruxo.jpg",
      alt: "Detalhe de página de Yanayag: um bruxo de túnica listrada e chapéu alto num corredor de pedra, com um sol negro ao fundo",
    },
  },
  // Os banners da Home do título, que lá não aparecem enquanto ele é
  // `unlisted` (ver lib/data/home-banners.ts): aqui são respiro entre os
  // blocos de texto. "Solar e Eclipse" são a frente e o verso da Capa Solar.
  interlude: {
    videoSrc: "/videos/home/yanayag-solar-v2.mp4",
    videoSrcHevc: "/videos/home/yanayag-solar-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/yanayag-solar-v2-square.mp4",
    alt: "Yanayag: uma aventura no Reino dos Bruxos. Edição com 2 capas: Solar e Eclipse.",
  },
  world: {
    heading: "Uma fantasia para quem gosta de se perder em mundos desconhecidos",
    body: [
      "A inspiração de Yanayag passa por uma tradição literária muito particular.",
      "Alcatena já revelou que a obra foi influenciada pelo universo fantástico de Lord Dunsany, especialmente por sua capacidade de criar terras imaginárias e mundos que parecem existir \"além dos campos que conhecemos\". O artista também reconhece ecos de autores como Clark Ashton Smith e o primeiro H. P. Lovecraft nesse tipo de imaginário.",
      "Essa influência ajuda a compreender a atmosfera da obra.",
      "Yanayag não é simplesmente uma fantasia medieval convencional.\nNão espere apenas castelos, cavaleiros e dragões.\nAqui, a imaginação pode assumir qualquer forma.",
      "Há bruxos e confrarias misteriosas, seres de aparência impossível, criaturas grotescas, entidades sobrenaturais, povos estranhos e lugares que parecem ter sido arrancados de algum antigo livro de mitologia que nunca existiu.",
      "É uma fantasia que convida o leitor a fazer aquilo que Alcatena faz tão bem: explorar o desconhecido.",
    ],
    preview: 2,
    media: {
      kind: "image",
      src: "/images/campanha/yanayag/floresta.jpg",
      alt: "Detalhe de página de Yanayag: um rosto de pedra gigante, com uma porta no lugar da boca, entre as árvores de uma floresta",
    },
  },
  pages: {
    heading: "Uma obra em que cada página esconde um novo mundo",
    body: [
      "Uma das grandes forças de Yanayag está justamente em sua construção de mundo.",
      "Alcatena não se limita a desenhar personagens.\nEle cria culturas, religiões, arquitetura, criaturas, símbolos e mitologias.",
      "Em determinado momento da narrativa, Yanayag chega a uma comunidade cujos habitantes apresentam ao protagonista suas crenças, deuses e tradições por meio de histórias em quadrinhos que funcionam como uma espécie de \"livros sagrados\" dentro daquele próprio universo.",
      "É uma ideia fascinante: uma história em quadrinhos dentro de outra história em quadrinhos, utilizada para apresentar a cosmogonia e as tradições de um povo fictício.",
      "O próprio Alcatena comentou que gostaria de desenvolver ainda mais essas \"aventuras cosmogônicas\" que aparecem na obra.",
      "É esse tipo de detalhe que faz de Yanayag uma obra tão especial para quem aprecia quadrinhos de fantasia.",
      "Você não está apenas acompanhando uma aventura.\nEstá descobrindo um mundo.",
    ],
    preview: 2,
  },
  // As 288 páginas são as da edição argentina, nomeada no texto; a ficha ao
  // lado é a da brasileira, com 276.
  edition: {
    heading: "Uma edição para quem ama quadrinhos de fantasia",
    body: [
      "A edição original argentina de Yanayag: En el Reino de los Brujos foi publicada em 2016 e possui 288 páginas.",
      "Ou seja: estamos diante de uma obra substancial, que oferece ao leitor uma experiência completa e imersiva.",
      "Yanayag é indicada para quem gosta de:",
      {
        list: [
          "Fantasia heroica",
          "Espada e feitiçaria",
          "Mundos imaginários",
          "Mitologia e magia",
          "Criaturas fantásticas",
          "Horror e fantasia sombria",
          "Literatura fantástica",
          "Quadrinhos autorais",
          "A arte inconfundível de Enrique Alcatena",
        ],
      },
      "Mas, acima de tudo, é uma obra para quem ainda gosta de abrir um quadrinho e sentir aquela velha e maravilhosa sensação de: \"Eu nunca vi nada parecido com isso antes.\"",
    ],
  },
  specialEdition: {
    bookSlug: "yanayag-noite",
    name: "Capa Lunar",
    kicker: "Especial dos Editores",
    headline: "A Capa Lunar",
    tagline: "400 exemplares. Uma capa especial. Uma edição para colecionadores.",
    badge: "400 exemplares numerados",
    banner: {
      videoSrc: "/videos/home/yanayag-lua-v2.mp4",
      videoSrcHevc: "/videos/home/yanayag-lua-v2.hevc.mp4",
      videoSrcMobile: "/videos/home/yanayag-lua-v2-square.mp4",
      alt: "Yanayag: uma aventura no Reino dos Bruxos. Tiragem limitada com capa dupla da Lua.",
    },
    preview: 2,
    body: [
      "Há algo diferente reservado para quem quiser levar Yanayag para casa de uma maneira ainda mais especial.",
      "A edição regular da HQ terá sua Capa Solar, concebida para apresentar ao leitor o universo fantástico criado por Enrique Alcatena e Eduardo Mazzitelli.",
      "Mas nós, os editores, quisemos ir um pouco além.",
      "Por isso, criamos uma edição especial e rigorosamente limitada a apenas 400 exemplares numerados, com uma capa exclusiva: a Capa Lunar.",
      "O conteúdo da HQ é o mesmo, mas a edição que você terá em mãos será diferente.",
      "Cada exemplar da Capa Lunar receberá uma numeração individual, tornando cada uma das 400 cópias parte de uma tiragem limitada e definida desde sua origem. Não haverá uma quantidade indefinida dessa versão especial circulando posteriormente: serão 400 exemplares numerados.",
    ],
    ctaLabel: "Reservar Capa Lunar",
    chapters: [
      {
        heading: "Por que a Capa Lunar?",
        body: [
          "Porque Yanayag é uma história sobre atravessar fronteiras.",
          "É sobre entrar em territórios desconhecidos, encontrar mundos que parecem existir além da realidade que conhecemos e descobrir aquilo que se esconde para além dos mapas.",
          "E talvez não exista imagem melhor para representar esse outro lado de Yanayag do que a Lua.",
          "Se a Capa Solar representa a entrada no mundo de Yanayag, a Capa Lunar representa aquilo que encontramos quando avançamos ainda mais para dentro dele: o desconhecido, o misterioso, o fantástico.",
          "É a mesma obra.\nÉ o mesmo universo.\nMas é uma outra porta de entrada.",
        ],
        // Sem mídia: a faixa que ficava aqui, recortada em 4:3, foi para o
        // topo da edição especial, inteira (pedido da editora, 08/12/2026).
      },
      {
        heading: "Para quem gosta de colecionar",
        body: [
          "A Capa Lunar, Especial dos Editores, foi pensada especialmente para quem não quer apenas ler Yanayag, mas também guardar uma edição diferenciada dessa obra.",
          "São somente 400 exemplares numerados.",
          "Isso significa que cada leitor que adquirir essa edição terá em mãos um exemplar pertencente a uma tiragem limitada, concebida desde o início como uma edição especial.",
          "Para quem acompanha o trabalho de Enrique Alcatena, para quem aprecia quadrinhos autorais e, principalmente, para quem gosta de edições especiais, numeradas e limitadas, essa é uma oportunidade de ter uma versão diferente de Yanayag.",
        ],
        media: {
          kind: "image",
          src: "/images/campanha/yanayag/lombada.jpg",
          alt: "Lombada e quina da Capa Lunar de Yanayag, com o selo da Hocus Pocus",
        },
      },
    ],
    choice: {
      heading: "Solar ou Lunar?",
      body: [
        "A edição regular traz a Capa Solar.\nA edição especial traz a Capa Lunar.",
        "Duas capas para uma mesma jornada.\nUma iluminada pelo dia.\nOutra guardada pela noite.",
        "E somente 400 exemplares terão essa segunda capa.",
        "Se você quer fazer parte dessa tiragem especial, a Capa Lunar é a sua oportunidade.",
        "Yanayag, Especial dos Editores.\n400 exemplares numerados.\nUma capa exclusiva.",
        "Uma edição feita para quem gosta de guardar histórias, e também de guardar a história de suas próprias coleções.",
      ],
      regularNote: "Edição regular",
      specialNote: "Especial dos Editores\n400 exemplares numerados",
      // A editora prefere a lua branca no fundo azul neste cartão.
      specialBackCoverAlt:
        "Capa Lunar de Yanayag: o bruxo sentado no cubo de símbolos diante de uma lua branca, em fundo azul",
    },
  },
  closing: [
    {
      heading: "Alcatena e Mazzitelli: uma parceria mágica",
      body: [
        "Há algo especial quando esses dois artistas trabalham juntos.",
        "Mazzitelli cria mundos que parecem não ter fim.\nAlcatena dá a esses mundos uma aparência que parece impossível.",
        "O roteiro abre as portas.\nO desenho nos faz atravessá-las.\nE, quando percebemos, já estamos muito longe de casa.",
        "Yanayag é uma celebração da imaginação. Uma obra que resgata o prazer de explorar territórios desconhecidos, de conhecer criaturas impossíveis e de acreditar que, em algum lugar além dos mapas, ainda existem reinos que ninguém jamais visitou.",
      ],
      media: {
        kind: "image",
        src: "/images/campanha/yanayag/alcatena-e-mazzitelli.jpg",
        alt: "Enrique Alcatena e Eduardo Mazzitelli conversando à mesa de um café, diante da janela",
        aspect: "16/9",
      },
    },
  ],
  finale: {
    heading: "Agora, o Reino dos Bruxos pode ser seu",
    reasons: [
      "Se você é fã de Enrique Alcatena, esta é uma oportunidade de conhecer uma de suas obras mais fascinantes no campo da fantasia autoral.",
      "Se você gosta de Eduardo Mazzitelli, encontrará aqui mais uma demonstração da capacidade do roteirista de construir universos com identidade própria.",
      "E se você simplesmente ama quadrinhos de fantasia, prepare-se para uma jornada por um mundo onde a imaginação não conhece fronteiras.",
    ],
    call: "Yanayag está esperando por você.\nAbra o livro.\nAtravesse o portal.\nEntre no Reino dos Bruxos.\nE descubra o que existe além dos campos que conhecemos.",
  },
} as const;

export const CAMPAIGN: Campaign = campaignSchema
  .refine(
    (campaign) =>
      [campaign.bookSlug, ...campaign.otherBookSlugs, campaign.specialEdition?.bookSlug]
        .every((slug) => slug === undefined || BOOKS_BY_SLUG.has(slug)),
    { message: "Campanha aponta para um livro que não existe em lib/data/books" },
  )
  .parse(RAW_CAMPAIGN);

// `status` é dado explícito (a página é estática; uma data calculada no
// servidor congelaria no build), então nada além do build percebe uma
// campanha "ativa" com o prazo já vencido — e a página mostraria "PRAZO
// ENCERRADO" ao lado de um CTA ativo. Aviso, não erro: não trava deploy.
const todayIso = new Date().toISOString().slice(0, 10);
if (CAMPAIGN.status === "ativa" && CAMPAIGN.endsAt !== null && CAMPAIGN.endsAt < todayIso) {
  console.warn(
    `[campanha] "${CAMPAIGN.title}" está como "ativa", mas o prazo terminou em ${CAMPAIGN.endsAt}. Atualize endsAt ou status em lib/data/campaigns.ts.`,
  );
}
