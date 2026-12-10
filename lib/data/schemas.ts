import { z } from "zod";

import { hasBalancedEmphasis } from "../emphasis";

/**
 * Contrato de dados de todo o site.
 *
 * Os arrays em `universes.ts` / `lib/data/books` / `campaigns.ts` são validados no
 * topo do módulo (`schema.parse(...)`), que roda uma única vez por processo —
 * em rota estática, roda no `next build` e nunca mais. Um slug digitado errado
 * derruba o boot em vez de virar página em branco.
 */

const slug = z
  .string()
  .regex(/^[a-z0-9-]+$/, "Slug deve ser ASCII em kebab-case (sem acentos)");

/** Valor monetário em centavos, para não carregar float. Formatação só em
 * `lib/format-price.ts`. */
const money = z.object({
  amount: z.number().int().nonnegative(),
  currency: z.literal("BRL"),
});
type Money = z.infer<typeof money>;

/** Preço "de" (riscado) só faz sentido acima do preço cobrado: igual ou
 * abaixo, a vitrine anunciaria um desconto que não existe. Vale para livro e
 * para combo. */
export function isOriginalPriceAbovePrice(item: { price: Money; originalPrice?: Money }): boolean {
  return item.originalPrice === undefined || item.originalPrice.amount > item.price.amount;
}

const image = z.object({ src: z.string().min(1), alt: z.string().min(1) });

/** Texto em que os trechos entre `**` saem em destaque (ver `lib/emphasis.ts`). */
const emphasizedText = z
  .string()
  .min(1)
  .refine(hasBalancedEmphasis, "Ênfase aberta com ** e não fechada");

/**
 * Um bloco de texto da editora: parágrafo (string; `\n` quebra a linha dentro
 * dele) ou lista de itens curtos, que vira etiquetas (`list`).
 */
const storyBlock = z.union([
  emphasizedText,
  z.object({ list: z.array(z.string().min(1)).min(1) }),
]);
export type StoryBlock = z.infer<typeof storyBlock>;

/** Quantos blocos do texto ficam à mostra; o resto vai para trás do "Leia
 * mais". Sem ele, o texto aparece inteiro. */
const storyPreview = z.number().int().positive();

/** Trecho de texto com título próprio, como vem no documento da editora. */
const storySection = z.object({
  heading: z.string().min(1),
  body: z.array(storyBlock).min(1),
  preview: storyPreview.optional(),
  /** Opcional: imagem ou vídeo (mudo, loop) ao lado do texto. Sem ela, o
   * título fica numa coluna e o texto na outra. */
  media: z
    .object({
      kind: z.enum(["image", "video"]),
      src: z.string().min(1),
      alt: z.string().min(1),
      /** Opcional: proporção do quadro da imagem. Padrão 4:3; "16/9" para foto
       * larga que perderia gente nas bordas se fosse recortada. */
      aspect: z.enum(["4/3", "16/9"]).optional(),
    })
    .optional(),
});
export type StoryMedia = NonNullable<z.infer<typeof storySection>["media"]>;
export type StorySection = z.infer<typeof storySection>;

/** Vídeos de um banner (Hero da Home, faixas de campanha) — mudo/loop/autoplay,
 * sem texto sobreposto. */
const bannerVideo = z.object({
  videoSrc: z.string().min(1),
  /** Opcional: recorte quadrado (1080x1080) do mesmo plano, usado no lugar de
   * `videoSrc` em telas mobile (abaixo do breakpoint `sm`). Sem ele, o hero
   * cai no vídeo widescreen também no mobile. */
  videoSrcMobile: z.string().min(1).optional(),
  /** Opcional: o mesmo `videoSrc` em HEVC (tag `hvc1`), mais nítido no mesmo
   * peso. Só é usado onde o navegador decodifica HEVC (`canPlayType`) —
   * nos demais, e no mobile, fica o `videoSrc` H.264 de sempre. */
  videoSrcHevc: z.string().min(1).optional(),
});

/** Faixa de vídeo entre as seções de uma campanha. O `alt` diz o que está
 * escrito na arte. */
const campaignVideoBanner = bannerVideo.extend({ alt: z.string().min(1) });
export type CampaignVideoBanner = z.infer<typeof campaignVideoBanner>;

/** Tonalidades dos universos. Vira classe literal no componente (ver nota abaixo). */
export const toneSchema = z.enum(["garnet", "navy", "brown", "forest"]);
export type Tone = z.infer<typeof toneSchema>;

export const universeSchema = z.object({
  slug,
  /** Ordena os universos na prateleira da Home. */
  order: z.number().int().positive(),
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  tone: toneSchema,
  /** Opcional: arte de fundo do card do universo (Home/Catálogo), sobre o
   * gradiente de `tone`. Preencher só quando a editora enviar a ilustração.
   * Quando a arte retrata uma edição específica (ex. Art Edition), `title` e
   * `author` sobrepõem o nome do universo e a tagline no card. */
  image: z
    .object({
      src: z.string().min(1),
      alt: z.string().min(1),
      title: z.string().min(1).optional(),
      author: z.string().min(1).optional(),
    })
    .optional(),
  /** Opcional: seção institucional que explica como as coleções do universo
   * se organizam ("Entenda as Coleções"), exibida nas páginas dos livros
   * dele. */
  collectionsGuide: z
    .object({
      /** Vídeo decorativo (mudo, loop) ao lado do texto. */
      videoSrc: z.string().min(1),
      heading: z.string().min(1),
      paragraphs: z.array(z.string().min(1)).min(1),
      whereToStart: z.string().min(1),
      whereToStartBody: z.string().min(1),
    })
    .optional(),
  /** Opcional: ilustração e título do bloco "Sobre o Universo" nas páginas
   * dos livros deste universo. Sem ela, o bloco não aparece. Preencher só
   * quando a editora já enviou a arte. */
  showcase: z
    .object({
      title: z.string().min(1),
      image,
    })
    .optional(),
  /** Opcional: composição decorativa "família do universo" — fundo
   * ilustrado + capas dos livros do universo posicionadas como numa arte só,
   * no lugar do grid genérico de `RelatedBooks` nas páginas desses livros.
   * Preencher só quando a editora enviar a arte composta (fundo + capas já
   * recortadas). Toda capa leva `bookSlug` (validado contra o catálogo em
   * `lib/data/books`) — inclusive a do livro da página, cujo link aponta
   * para ela mesma, mantendo o hover/zoom consistente com as demais. Na
   * página de outra edição do título (`Book.editionOf`), a capa passa a
   * apontar para essa edição — ver `getUniverseFamilyCovers`. `position` é
   * em % dentro do palco (razão 1920/1080 da arte original), extraída da
   * bounding box real de cada capa. */
  family: z
    .object({
      backgroundSrc: z.string().min(1),
      covers: z
        .array(
          z.object({
            bookSlug: slug,
            caption: z.string().min(1),
            image: z.object({
              src: z.string().min(1),
              alt: z.string().min(1),
              width: z.number().int().positive(),
              height: z.number().int().positive(),
            }),
            position: z.object({
              top: z.number().min(0).max(100),
              left: z.number().min(0).max(100),
              width: z.number().min(0).max(100),
            }),
          }),
        )
        .min(1),
    })
    .optional(),
});
export type Universe = z.infer<typeof universeSchema>;
export type UniverseFamilyCover = NonNullable<Universe["family"]>["covers"][number];

export const bookSchema = z.object({
  slug,
  title: z.string().min(1),
  subtitle: z.string().optional(),
  universeSlug: slug,
  /** Opcional: slug do título do qual este é outra edição (tradução, edição
   * de arte). Edições do mesmo título não aparecem como "outros livros do
   * universo" uma da outra, e a capa do título na composição do universo
   * aponta para a edição da página (ver `get-book.ts`). */
  editionOf: slug.optional(),
  /** Opcional: bandeira exibida ao lado do título (página do livro, card do
   * catálogo e card de upsell), para sinalizar edição impressa em outro
   * idioma (ex. "us" em `mr-plant-a-biped-among-plants`). A página em si
   * segue em português: o site tem um idioma só. */
  languageFlag: z.enum(["us"]).optional(),
  author: z.object({
    name: z.string().min(1),
    /** Opcional: nem todo autor cadastrado já tem bio recebida da editora. */
    bio: z.string().min(1).optional(),
    /** Opcional: obra em dupla (ou mais) em que a editora mandou uma bio por
     * pessoa, na ordem do crédito. Com ela, "Sobre o Autor" vira "Sobre os
     * Autores" e `bio` não é usada. */
    people: z
      .array(z.object({ name: z.string().min(1), bio: z.string().min(1) }))
      .min(2)
      .optional(),
  }),
  /** Opcional: ficha de catálogo pode chegar antes da sinopse final. */
  synopsis: emphasizedText.optional(),
  /** Trecho curto do livro, exibido em destaque na página de detalhe. */
  excerpt: z.string().optional(),
  /** Opcional: selo de premiação (ex. "Finalista Jabuti"), exibido junto de
   * "O Livro" na página de detalhe. Preencher só quando o título tiver prêmio
   * a divulgar. */
  awardBadge: image.optional(),
  coverAlt: z.string().min(1),
  coverTone: toneSchema,
  /** Opcional: preview em vídeo (mudo, loop) que substitui a capa estática.
   *  O verso (`back`) mora dentro da frente porque não existe sem ela: é a
   *  outra face do mesmo quadro. */
  coverVideo: z
    .object({
      /** Preview em vídeo (mudo, loop) que substitui a capa estática no card. */
      src: z.string().min(1),
      /** Ajusta o zoom do vídeo dentro do quadro: <1 reduz (capas de caixa/estojo,
       *  mais largas que um livro), >1 amplia (vídeo cujo enquadramento original
       *  deixa o livro pequeno no quadro). */
      scale: z.number().positive().max(2).optional(),
      /** Como o vídeo preenche o quadro: "cover" (padrão) recorta as bordas para
       *  preencher tudo; "contain" nunca corta, sobra moldura nos lados que não
       *  fecham a proporção — usar quando a animação (giro/zoom de câmera) faz o
       *  objeto encostar na borda do próprio vídeo em algum ponto do loop, e um
       *  recorte fixo corta a peça em vez de só o fundo. */
      fit: z.enum(["cover", "contain"]).optional(),
      /** Opcional: mesmo giro da frente (`src`), mas com a contracapa. Quando
       *  presente, a página do livro (só ela — o card do catálogo não) ganha um
       *  botão abaixo da capa que vira o exemplar. Sai do mesmo render de 200
       *  frames que a frente (ver a skill `preparar-video-capa`), então reaproveita
       *  o `scale`/`fit` da frente do título sem ajuste próprio — salvo
       *  o `offsetY`, o `scale` e o `phase` abaixo,
       *  quando as duas passadas do render não saíram na mesma altura, no mesmo
       *  tamanho ou girando para o mesmo lado. */
      back: z
        .object({
          src: z.string().min(1),
          /* Os três ajustes abaixo devolvem o verso ao enquadramento da frente
           * quando as duas passadas do render não saíram iguais — a frente é
           * sempre a referência e não se mexe. Medir em vez de chutar: o
           * método de cada um está na skill `preparar-video-capa` ("Calibrar o
           * par frente/verso"). */
          /** Opcional: sobe (negativo) ou desce (positivo) o verso, em % da
           *  altura do vídeo — livro mais baixo/alto no render do verso. */
          offsetY: z.number().min(-50).max(50).optional(),
          /** Opcional: amplia (>1) ou reduz (<1) o verso — câmera em outra
           *  distância. É o inverso do que se mede: verso 4,4% menor pede 1,045. */
          scale: z.number().positive().max(2).optional(),
          /** Opcional: desloca o verso no tempo, em fração do loop (0,5 = meia
           *  volta) — verso rendido espelhado, girando para o lado contrário. */
          phase: z.number().min(-1).max(1).optional(),
        })
        .optional(),
    })
    .optional(),
  /** Opcional: vídeo em faixa cheia (mudo, loop), entre a seção de exemplar e a do universo. */
  videoBannerSrc: z.string().optional(),
  /** Opcional: variante noturna de `videoBannerSrc` — quando presente, a faixa
   * ganha um botão sol/lua para alternar entre as duas versões (ex.: uma
   * floresta que muda de dia para noite). Preencher só quando a editora
   * enviar as duas versões do mesmo plano. */
  videoBannerNightSrc: z.string().optional(),
  /** Opcional: comparação com a edição-base da qual este título deriva (ex.:
   * Necroplanta é uma variante de "Os Contos do Planta — Vol. 2"). Renderiza
   * duas pranchas do miolo lado a lado com um "X" entre elas — só a
   * ilustração, com sombra leve, sem capa real —, cada uma com o título
   * embaixo, seguidas de um texto de destaque
   * sobre a tiragem/edição. Preencher só quando o livro for uma
   * variante/edição especial de outro título já cadastrado em `lib/data/books`.
   *
   * `basePageSrc`/`pageSrc` (opcionais, em `public/images/comparacao/`): a
   * mesma prancha do miolo nas duas edições, exibida sozinha em cada lado
   * para comparar a cor. Já em paisagem (1400×989) — a prancha comparada
   * aqui é sempre uma página larga de miolo. Sem elas, fica uma caixa neutra
   * no lugar. */
  compareEdition: z
    .object({
      baseBookSlug: slug,
      headline: z.string().min(1),
      description: z.string().min(1),
      basePageSrc: z.string().min(1).optional(),
      pageSrc: z.string().min(1).optional(),
    })
    .optional(),
  /** Opcional: conteúdo de uma caixa/kit — vídeo da caixa abrindo seguido dos
   * itens individuais em vídeo, exibido logo abaixo da ficha técnica.
   * `openingVideoSrc` pode chegar depois dos itens; a seção renderiza só com
   * os itens até lá. Preencher apenas quando o título for uma caixa/edição
   * especial com múltiplos itens fotografados em vídeo pela editora. */
  boxContents: z
    .object({
      openingVideoSrc: z.string().optional(),
      items: z
        .array(
          z.object({
            videoSrc: z.string().min(1),
            label: z.string().min(1).optional(),
          }),
        )
        .min(1),
    })
    .optional(),
  /** Opcional: outras fotos do livro (miolo, verso, detalhes), exibidas como galeria abaixo da capa. */
  gallery: z.array(image).optional(),
  /** Opcional: camadas de imagem da seção de parallax entre o hero e "O Livro",
   * ordenadas de trás pra frente (fundo → primeiro plano). Cada camada reage
   * ao scroll de um jeito próprio: `shift`/`shiftX` são o deslocamento
   * acumulado em px do início ao fim do percurso (o sinal define a direção —
   * negativo sobe / vai pra esquerda), `zoom` é a escala extra acumulada no
   * fim do percurso (`0.1` = 10% maior) e `origin` é a borda em que a camada
   * está ancorada (copa no topo, arbusto na base). O `shift` precisa levar a
   * camada para fora pela borda do `origin`: no sentido contrário o recorte
   * descola e aparece o corte reto da arte. Camada com tudo em `0` fica
   * estática. */
  parallax: z
    .array(
      z.object({
        src: z.string().min(1),
        shift: z.number(),
        shiftX: z.number().optional(),
        zoom: z.number().min(0).optional(),
        origin: z.enum(["top", "center", "bottom"]).optional(),
      }),
    )
    .min(1)
    .optional(),
  /** Opcional: borda da arte de parallax a manter em quadro no mobile. A faixa
   * é larga e baixa (1440x400) e o `object-cover` cobre a altura — no celular
   * sobra menos da metade da largura, e o recorte central corta os personagens
   * das duas bordas. Só vale abaixo de `sm`; sem isso, recorte centralizado. */
  parallaxMobileAnchor: z.enum(["left", "right"]).optional(),
  /** Opcional: ficha técnica completa (ISBN, dimensões etc.) chega depois do cadastro inicial. */
  specs: z
    .object({
      pages: z.number().int().positive(),
      isbn: z.string().regex(/^\d{3}-\d{10}$/, "ISBN-13 no formato 978-XXXXXXXXXX"),
      /** Encadernação e acabamentos, como vem na ficha da editora. Texto livre
       * de propósito: além de "Capa dura"/"Brochura", a editora descreve
       * acabamentos específicos por título (ex. "Capa Holográfica Plástica"). */
      format: z.string().min(1),
      dimensions: z.string().min(1),
      /** Opcional: peso do exemplar, como na ficha da editora (ex. "200 g"). */
      weight: z.string().min(1).optional(),
      /** Opcional: quem ilustra, quando a ficha da editora credita à parte
       * (obra em que roteiro e arte são de pessoas diferentes). */
      illustrations: z.string().min(1).optional(),
      language: z.string().default("Português"),
      edition: z.string().min(1),
      publishedAt: z.iso.date(),
    })
    .optional(),
  price: money,
  /** Opcional: preço "de" (riscado), em centavos, quando o título está em
   * promoção. Sai cortado antes de `price` em toda vitrine do livro. Na Wix é
   * o "preço comparativo" (`compareAtPrice`) do produto: mudou aqui, mudar lá.
   * Tem que ficar acima de `price` (ver `isOriginalPriceAbovePrice`). */
  originalPrice: money.optional(),
  /** Frete grátis incluso: vira um selo junto do preço, como nos combos. O
   * selo só anuncia; quem cobra o frete é a tabela de frete da Wix, que
   * precisa estar zerada para o checkout cumprir o que o site promete. */
  freeShipping: z.boolean().default(false),
  /** Opcional: ID do produto correspondente no Wix Stores (Catalog V3).
   * Sem ele, o título não pode ser comprado: o botão mostra "Em breve" —
   * ver `resolveCartAvailability` em `lib/data/book-availability.ts`.
   * Cadastro do produto acontece no painel Wix, fora deste repo; aqui só
   * guardamos o ID pra apontar pra ele. */
  wixProductId: z.string().min(1).optional(),
  /** Default "disponivel": status real por título chega junto da ficha técnica. */
  status: z.enum(["disponivel", "pre-venda", "esgotado"]).default("disponivel"),
  /** Onde o título aparece. Default "catalog".
   * - `catalog`: página própria e vitrine geral (`/catalogo`, "outros livros
   *   do universo", banners da Home).
   * - `unlisted`: página no ar, mas fora da vitrine geral — links diretos
   *   (ex. o CTA de uma campanha) seguem funcionando. Para títulos que por
   *   enquanto só aparecem dentro de uma campanha.
   * - `hidden`: sem página (404) e fora de toda vitrine. Os dados continuam
   *   aqui — o título ainda pode ser vendido onde for citado pelo slug (ex. a
   *   edição especial de uma campanha). */
  visibility: z.enum(["catalog", "unlisted", "hidden"]).default("catalog"),
  /** Opcional: still da capa usado no card da prateleira de destaque da
   * Home — arte própria para essa vitrine, distinta do preview em vídeo do
   * catálogo (`coverVideo`). Ter a imagem é o que põe o título em destaque. */
  featuredCardImage: image.optional(),
  /** Opcional: item avulso (ex. exemplar autografado) vendido junto do livro. */
  upsell: z
    .object({
      title: z.string().min(1),
      description: z.string().min(1),
      price: money,
      ctaLabel: z.string().min(1).default("Adicionar ao pedido"),
      /** Opcional: produto próprio do upsell no Wix Stores — mesma regra do
       * `wixProductId` do livro: sem ele, o botão mostra "Em breve". */
      wixProductId: z.string().min(1).optional(),
    })
    .optional(),
});
export type Book = z.infer<typeof bookSchema>;
/** O registro como é escrito em `lib/data/books/<slug>.ts`, antes dos defaults. */
export type BookInput = z.input<typeof bookSchema>;
export type BookStatus = Book["status"];
export type CoverVideo = NonNullable<Book["coverVideo"]>;

export const comboSchema = z.object({
  slug,
  title: z.string().min(1),
  description: z.string().min(1),
  /** Opcional: banner dedicado (arte da editora). Sem ele, o card cai no
   * fallback de capas dos livros do kit lado a lado. */
  image: image.optional(),
  /** Slugs dos livros que compõem o kit — a ordem é a das capas no banner. */
  bookSlugs: z.array(slug).min(2),
  /** Páginas de livro em que o combo aparece. É lista própria, não derivada de
   * `bookSlugs`: a editora escolhe onde divulgar cada combo, e nem sempre é a
   * página de quem está no kit (o COMBO 2 aparece na página da graphic novel
   * em inglês, que não faz parte dele — ver `lib/data/combos.ts`). */
  showOnBookSlugs: z.array(slug).min(1),
  /** Preço promocional final do combo, em centavos. */
  price: money,
  /** Preço "de" (riscado), em centavos, como a editora informou na planilha.
   * Não dá pra somar o preço dos livros do kit: a Caixa de Relíquias já traz o
   * Contos do Planta 2 dentro, então o volume aparece no banner sem ser cobrado
   * à parte. Ausente quando o combo não tem desconto sobre o avulso (COMBO 3) —
   * aí o banner não mostra preço riscado. */
  originalPrice: money.optional(),
  /** Frete grátis incluso na oferta — vira uma linha abaixo do preço. */
  freeShipping: z.boolean().default(false),
  ctaLabel: z.string().min(1).default("Comprar combo"),
  /** Opcional: ID do produto correspondente no Wix Stores (Catalog V3) — o
   * kit precisa de um produto próprio criado no painel, a Wix não compõe
   * produtos a partir de outros produtos automaticamente. Sem ele, o botão do
   * combo mostra "Em breve" — ver `resolveCartAvailability` em
   * `lib/data/book-availability.ts`. */
  wixProductId: z.string().min(1).optional(),
});
export type Combo = z.infer<typeof comboSchema>;

export const campaignSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  kind: z.enum(["lancamento", "pre-venda", "evento", "assinatura"]),
  startsAt: z.iso.date(),
  endsAt: z.iso.date().nullable(),
  /**
   * Status é dado explícito, não derivado de `new Date()`: em Server Component
   * estático a data congela no build e a campanha ficaria "ativa" para sempre.
   */
  status: z.enum(["ativa", "em-breve", "encerrada"]),
  tone: toneSchema,
  /** Rótulo dos botões de compra do título principal na página. */
  ctaLabel: z.string().min(1),
  /** Opcional: como a edição do título principal é chamada quando há outra ao
   * lado para escolher (ex. "Capa Solar"). Sem ele, vale o título do livro. */
  editionName: z.string().min(1).optional(),
  /** Título principal da campanha: dele saem a vitrine, a ficha técnica, o
   * autor, o parallax e (sem `gallery` própria) as páginas internas — sem
   * duplicar dado que já vive em `lib/data/books`. */
  bookSlug: slug,
  /** Demais títulos citados ("Também nesta campanha"), além do principal. */
  otherBookSlugs: z.array(slug).default([]),
  /** Opcional: arte da faixa de abertura — vídeo (mudo/loop/autoplay, como o
   * `videoBannerSrc` do livro) ou imagem. Sem ela, a faixa cai na cor lavada
   * do `tone`. */
  banner: z
    .object({
      kind: z.enum(["image", "video"]),
      src: z.string().min(1),
      alt: z.string().min(1),
      /** Só para vídeo, todos opcionais: versão menor para telas abaixo de
       * `sm`, o mesmo vídeo em HEVC (onde o navegador decodifica) e o
       * primeiro quadro em JPG, que aparece enquanto o vídeo carrega. */
      srcMobile: z.string().min(1).optional(),
      srcHevc: z.string().min(1).optional(),
      poster: z.string().min(1).optional(),
    })
    .optional(),
  /**
   * Opcional: a meta em dinheiro. Sem ela a página omite a barra de progresso e
   * mostra só o CTA — campanha de evento ou assinatura não tem meta. Na
   * pré-venda é meta de vendas; nos outros tipos, de financiamento coletivo, que
   * o Wix Payments não aceita: conferir o meio de pagamento antes de preencher.
   */
  funding: z
    .object({
      goal: money,
      /** Reserva escrita à mão: a página de campanhas soma as vendas da loja
       * (mais `offline`) e só usa este valor quando não consegue ler os
       * pedidos. */
      raised: money,
      /** Opcional: vendas feitas fora do site, somadas às da loja. */
      offline: money.optional(),
      /** Opcional: sem o número real da editora, a linha de apoiadores não
       * aparece. */
      backers: z.number().int().nonnegative().optional(),
    })
    .optional(),
  /* Os textos do projeto, na ordem em que a página os mostra — cada um com o
   * título e as ênfases do documento da editora. Todos opcionais: a seção sem
   * texto some ou fica só com o que tira do título principal. */
  /** O texto de "O Livro", depois da vitrine: o `heading` é a chamada que abre
   * a leitura. Sem ele, vale a `description`. */
  opening: storySection.optional(),
  /** Chamada da premissa na vitrine "Sobre o projeto". A premissa em si é a
   * sinopse do título principal, lida de `lib/data/books`. */
  synopsisHeading: z.string().min(1).optional(),
  /** O que a obra representa para os autores. As bios são outro texto, e vêm de
   * `lib/data/books`. */
  authors: storySection.optional(),
  /** Faixa de vídeo entre os autores e o resto do texto: um respiro no trecho
   * mais longo da página. */
  interlude: campaignVideoBanner.optional(),
  /** De onde vem a obra e que tipo de leitura ela é. */
  world: storySection.optional(),
  /** O que olhar no miolo: abre a fileira de páginas internas. */
  pages: storySection.optional(),
  /** A edição e para quem ela é, ao lado da ficha técnica. É aqui que entra o
   * dado da edição original (páginas, ano): o texto precisa nomear a edição de
   * origem, porque a ficha da brasileira fica na coluna ao lado e dois números
   * de páginas soltos confundiriam quem está comprando. */
  edition: storySection.optional(),
  /** Os textos que vêm depois das edições, na ordem. */
  closing: z.array(storySection).default([]),
  /** Opcional: o convite que fecha a página, terminando nos botões de compra. */
  finale: z
    .object({
      heading: z.string().min(1),
      /** Um parágrafo para cada leitor a quem a obra fala ("Se você é fã…"). */
      reasons: z.array(z.string().min(1)).min(1),
      /** A chamada acima dos botões; `\n` quebra a linha. */
      call: z.string().min(1),
    })
    .optional(),
  /** Opcional: amostras do miolo ("Visualização das páginas internas"). Sem
   * elas, a seção cai na galeria do título principal. */
  gallery: z.array(image).optional(),
  /** Opcional: edição especial do título da campanha (ex. variante de capa em
   * tiragem limitada), destacada numa seção própria no fim da página.
   *
   * `bookSlug` aponta para um título já cadastrado em `lib/data/books` — é dele que
   * saem capa em vídeo, alt e preço, como no resto da página. Fica fora de
   * `otherBookSlugs` de propósito: aquele array alimenta "Também nesta
   * campanha", e a edição especial merece vitrine própria, não uma miniatura
   * na grade. */
  specialEdition: z
    .object({
      bookSlug: slug,
      /** Como a edição é chamada nos botões e na escolha (ex. "Capa Lunar"). */
      name: z.string().min(1),
      kicker: z.string().min(1),
      headline: z.string().min(1),
      /** Opcional: linha de apoio sob o título, como o subtítulo de um livro. */
      tagline: z.string().min(1).optional(),
      /** Selo ao lado do preço (ex. o tamanho da tiragem). */
      badge: z.string().min(1),
      /** Opcional: faixa de vídeo que anuncia a edição, entre os textos dela e
       * a escolha entre as capas. Antes da vitrine fica a faixa do título
       * (`videoBannerSrc`), inteira, sem recorte. */
      banner: campaignVideoBanner.optional(),
      body: z.array(storyBlock).min(1),
      preview: storyPreview.optional(),
      ctaLabel: z.string().min(1).default("Reservar exemplar"),
      /** Textos que aprofundam a edição, abaixo da vitrine dela. */
      chapters: z.array(storySection).default([]),
      /** Opcional: a escolha entre a edição regular e esta, com as duas capas,
       * os dois preços e os dois botões lado a lado. */
      choice: storySection
        .extend({
          /** Linha de apoio sob o nome de cada edição. */
          regularNote: z.string().min(1),
          specialNote: z.string().min(1),
          /** Opcional: no cartão da escolha, a edição especial mostra o verso
           * da capa dupla (`coverVideo.back`) em vez da frente, com este alt. */
          specialBackCoverAlt: z.string().min(1).optional(),
        })
        .optional(),
    })
    .optional(),
});
export type Campaign = z.infer<typeof campaignSchema>;

/** Menor tempo aceito para um banner na tela. Abaixo disso o número quase
 * certamente foi escrito em segundos (`10`), não em milissegundos (`10_000`). */
const MIN_BANNER_AUTOPLAY_DELAY_MS = 1_000;

/** O que os dois tipos de banner da Home têm em comum. */
const homeBannerBase = bannerVideo.extend({
  /** Opcional: quanto tempo este banner fica na tela antes de o carrossel
   * avançar sozinho, em milissegundos. Sem ele vale o padrão do Hero (4 s).
   * Para arte com texto longo, que pede mais tempo de leitura. */
  autoplayDelayMs: z.number().int().min(MIN_BANNER_AUTOPLAY_DELAY_MS).optional(),
});

/**
 * Banner como é cadastrado em `lib/data/home-banners.ts`:
 * - `book` divulga um título — o link e o rótulo saem do livro, e o banner
 *   some sozinho se o livro sair da vitrine;
 * - `link` é uma chamada avulsa (ex. campanha), com destino e rótulo próprios.
 */
export const homeBannerInputSchema = z.discriminatedUnion("kind", [
  homeBannerBase.extend({ kind: z.literal("book"), bookSlug: slug }),
  homeBannerBase.extend({
    kind: z.literal("link"),
    href: z.string().min(1),
    /** Rótulo acessível do link no hero ("Ver <label>"). */
    label: z.string().min(1),
  }),
]);

/** Banner pronto para o Hero: destino e rótulo acessível já resolvidos. */
export type HomeBanner = z.infer<typeof homeBannerBase> & { href: string; label: string };
