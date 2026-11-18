import { z } from "zod";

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

const image = z.object({ src: z.string().min(1), alt: z.string().min(1) });

/** Tonalidades dos universos. Vira classe literal no componente (ver nota abaixo). */
export const toneSchema = z.enum(["garnet", "navy", "brown", "forest"]);
export type Tone = z.infer<typeof toneSchema>;

/** Texto do guia de coleções de um universo, num idioma. */
const collectionsGuideText = z.object({
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  whereToStart: z.string().min(1),
  whereToStartBody: z.string().min(1),
});

export const universeSchema = z.object({
  slug,
  /** Ordena os universos na prateleira da Home. */
  order: z.number().int().positive(),
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  /** Opcional: versão em inglês de `description`, usada em páginas de livro
   * com `locale: "en"` (ver `UniverseSection`). Sem ela, a seção cai no texto
   * em português mesmo numa página em inglês — preencher assim que o
   * universo tiver algum título impresso em outro idioma. */
  descriptionEn: z.string().min(1).optional(),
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
   * dele. `en` é usado nas páginas com `locale: "en"`; sem ele, cai no
   * texto em português. */
  collectionsGuide: z
    .object({
      /** Vídeo decorativo (mudo, loop) ao lado do texto. */
      videoSrc: z.string().min(1),
      pt: collectionsGuideText,
      en: collectionsGuideText.optional(),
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
  /** Idioma da edição impressa: define em que idioma a página do livro
   * renderiza os rótulos fixos de UI (botões, cabeçalhos de seção etc.).
   * Default "pt": só edições impressas em outro idioma (ex.
   * `mr-plant-a-biped-among-plants`) precisam declarar "en". */
  locale: z.enum(["pt", "en"]).default("pt"),
  /** Opcional: bandeira exibida ao lado do título (página do livro, card do
   * catálogo e card de upsell), para sinalizar edição impressa em outro
   * idioma (ex. "us" em `mr-plant-a-biped-among-plants`). Independe de
   * `locale`: a página pode seguir com rótulos em português e ainda assim
   * mostrar a bandeira. */
  languageFlag: z.enum(["us"]).optional(),
  author: z.object({
    name: z.string().min(1),
    /** Opcional: nem todo autor cadastrado já tem bio recebida da editora. */
    bio: z.string().min(1).optional(),
  }),
  /** Opcional: ficha de catálogo pode chegar antes da sinopse final. */
  synopsis: z.string().min(1).optional(),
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
          /** Opcional: sobe (negativo) ou desce (positivo) o vídeo do verso dentro do
           *  quadro, em % da altura do vídeo — só o verso, a frente não se mexe.
           *
           *  Existe porque nem todo par frente/verso saiu da mesma posição de câmera:
           *  em alguns títulos o livro aparece ~11% mais baixo no render do verso.
           *  Centrado o quadro não perdoa: o `scale` da frente, calibrado nela,
           *  amplia esse deslocamento e empurra o pé do livro para fora do
           *  recorte — a contracapa abre cortada na base.
           *
           *  Medir em vez de chutar: extraia frames dos dois vídeos e compare a altura
           *  do livro no quadro (ver nota nos títulos que usam o campo). */
          offsetY: z.number().min(-50).max(50).optional(),
          /** Opcional: amplia (>1) ou reduz (<1) o vídeo do verso dentro do quadro —
           *  só o verso, a frente é a referência e não se mexe.
           *
           *  Mesma origem do `offsetY` acima, mas no eixo do zoom: quando a
           *  passada do verso foi rendida com a câmera em outra distância, o livro
           *  muda de tamanho no meio da troca e o giro deixa de parecer o mesmo
           *  exemplar virando. É o caso do par do Yanayag, em que o livro sai 4,4%
           *  menor no verso.
           *
           *  O valor é a razão que devolve o verso ao tamanho da frente — inverso do
           *  que se mede: livro 4,4% menor (0,956 do tamanho da frente) pede
           *  `1 / 0,956 = 1,045`. Medir em vez de chutar: compare a caixa do livro
           *  no mesmo frame dos dois vídeos (os dois renders estão em fase, frame a
           *  frame) e tire a mediana ao longo do loop — a silhueta muda de tamanho
           *  durante o giro, então um frame só engana.
           *
           *  Com fundo branco nos dois lados, reduzir não abre emenda: o que aparece
           *  na borda é o branco do quadro contra o branco do render. */
          scale: z.number().positive().max(2).optional(),
          /** Opcional: desloca o verso dentro do loop, em fração do próprio loop
           *  (0,5 = meia volta). Só o verso se move no tempo; a frente é a
           *  referência.
           *
           *  Existe para o par cujo verso não é contracapa e sim segunda capa: ali o
           *  fornecedor espelhou a cena para render, e o livro do verso gira para o
           *  lado contrário ao da frente. Casados no mesmo instante do loop, virar a
           *  capa inverte o sentido do giro e a peça parece ir e voltar em vez de
           *  seguir girando.
           *
           *  Funciona porque a animação de capa é um balanço simétrico, não uma volta
           *  completa: o livro sai de um extremo, alcança o outro na metade do loop e
           *  retorna. Meia volta de defasagem devolve o mesmo ângulo andando para o
           *  mesmo lado — medido pela altura da silhueta em cada borda do livro, que
           *  dá o ângulo com sinal (ver a nota nos títulos que usam o campo). */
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
      language: z.string().default("Português"),
      edition: z.string().min(1),
      publishedAt: z.iso.date(),
    })
    .optional(),
  price: money,
  /** Opcional: link de compra chega junto da ficha técnica. */
  buyUrl: z.url().optional(),
  /** Opcional: ID do produto correspondente no Wix Stores (Catalog V3).
   * Sem ele, o item fica bloqueado no checkout — ver `available` em
   * `lib/cart/cart-context.tsx`. Cadastro do produto acontece no painel Wix,
   * fora deste repo; aqui só guardamos o ID pra apontar pra ele. */
  wixProductId: z.string().min(1).optional(),
  /** Default "disponivel": status real por título chega junto da ficha técnica. */
  status: z.enum(["disponivel", "pre-venda", "esgotado"]).default("disponivel"),
  /** Default `true`. `false` tira a página do ar (404) sem apagar os dados —
   * usado para títulos que ainda não devem ir ao público. */
  published: z.boolean().default(true),
  /** Default `true`. `false` tira o título da vitrine geral do catálogo
   * (`/catalogo` e "outros livros do universo") sem afetar `published` — a
   * página do livro continua no ar, então links diretos (ex. CTA de uma
   * campanha) seguem funcionando. Usado para títulos que só devem aparecer
   * dentro de uma campanha por enquanto. */
  catalogVisible: z.boolean().default(true),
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
    })
    .optional(),
});
export type Book = z.infer<typeof bookSchema>;
/** O registro como é escrito em `lib/data/books/<slug>.ts`, antes dos defaults. */
export type BookInput = z.input<typeof bookSchema>;
export type CoverVideo = NonNullable<Book["coverVideo"]>;
export type Locale = Book["locale"];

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
  buyUrl: z.url().optional(),
  /** Opcional: ID do produto correspondente no Wix Stores (Catalog V3) — o
   * kit precisa de um produto próprio criado no painel, a Wix não compõe
   * produtos a partir de outros produtos automaticamente. Sem ele, o combo
   * fica bloqueado no checkout — ver `available` em `lib/cart/cart-context.tsx`. */
  wixProductId: z.string().min(1).optional(),
});
export type Combo = z.infer<typeof comboSchema>;

export const campaignSchema = z.object({
  slug,
  title: z.string().min(1),
  kicker: z.string().min(1),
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
  ctaLabel: z.string().min(1),
  ctaHref: z.string().min(1),
  /**
   * O primeiro slug é o título principal da campanha: dele saem a ficha
   * técnica estimada, o criador e a galeria de páginas internas da página de
   * detalhe, sem duplicar dado que já vive em `lib/data/books`.
   */
  relatedBookSlugs: z.array(slug).default([]),
  /** Opcional: banner de abertura da página da campanha. Sem ele, a faixa cai
   * no gradiente do `tone`. */
  banner: image.optional(),
  /** Opcional: vídeo de abertura da campanha, mesmo padrão mudo/loop/autoplay
   * do `videoBannerSrc` do livro. Tem prioridade sobre `banner` quando os
   * dois existem. */
  bannerVideo: image.optional(),
  /**
   * Opcional: números do financiamento coletivo. Sem eles a página de detalhe
   * omite a barra de progresso e mostra só o CTA — campanha de evento ou
   * assinatura não tem meta em dinheiro.
   */
  funding: z
    .object({
      goal: money,
      raised: money,
      backers: z.number().int().nonnegative(),
    })
    .optional(),
  /**
   * Opcional: os dois parágrafos de abertura da campanha, nesta ordem — `[0]`
   * fecha a barra de arrecadação, logo abaixo do CTA (`campaign-progress`), e
   * `[1]` acompanha a capa na vitrine, emendado na sinopse do título
   * principal (`campaign-showcase`). Sem eles, a página usa `description` como
   * parágrafo único.
   *
   * O teto de dois é proposital (2026-09): o resto do texto do projeto tem
   * bloco próprio na página — `bookIntro`, `recommendedFor`, `authorNote`,
   * `galleryIntro` —, e um terceiro parágrafo aqui viraria de novo aquela
   * seção de texto corrido solta depois do parallax que a página perdeu.
   * Travar no schema evita cadastrar texto que não teria onde ser lido.
   */
  about: z.array(z.string().min(1)).min(1).max(2).optional(),
  /** Opcional: parágrafos que abrem o bloco "O Livro", antes da lista de
   * `recommendedFor` — o que a obra é e de onde ela vem. É aqui que entra o
   * dado da edição original (páginas, ano): o texto precisa nomear a edição
   * de origem, porque a ficha técnica da edição brasileira fica na coluna ao
   * lado e dois números de páginas soltos confundiriam quem está comprando. */
  bookIntro: z.array(z.string().min(1)).min(1).optional(),
  /** Opcional: frase que apresenta a lista de `recommendedFor`, depois de
   * `bookIntro`. Sem ela, a lista aparece sozinha. */
  recommendedIntro: z.string().min(1).optional(),
  /** Opcional: lista curta ("indicada para quem gosta de..."), renderizada
   * com marcadores logo abaixo de `recommendedIntro`, no bloco "O Livro". */
  recommendedFor: z.array(z.string().min(1)).min(1).optional(),
  /** Opcional: parágrafo que fecha o bloco "O Livro", depois da lista de
   * `recommendedFor` — o que o leitor leva da obra. */
  recommendedOutro: z.string().min(1).optional(),
  /** Opcional: parágrafo da campanha que fecha "Sobre o Autor", depois da bio
   * vinda de `lib/data/books` — a linhagem literária por trás da obra (influências,
   * referências assumidas). Fica na campanha, e não no `author.bio`, porque é
   * texto sobre este título: a bio é compartilhada por todos os livros do
   * mesmo autor. */
  authorNote: z.string().min(1).optional(),
  /** Opcional: amostras do miolo ("Visualização das páginas internas"). Sem
   * elas, a seção cai na galeria do título principal. */
  gallery: z.array(image).optional(),
  /** Opcional: parágrafos que abrem a seção da galeria, entre o título e a
   * fileira de páginas — o contexto que prepara o olhar antes de ver o miolo.
   * É array, e não texto corrido, para a seção poder empilhar um parágrafo por
   * vez na coluna de leitura, com o respiro certo entre eles, em vez de
   * depender de quebra de linha no meio da string. Sem ele, o carrossel vem
   * logo abaixo do título. */
  galleryIntro: z.array(z.string().min(1)).min(1).optional(),
  /** Opcional: edição especial do título da campanha (ex. variante de capa em
   * tiragem limitada), destacada numa seção própria no fim da página.
   *
   * `bookSlug` aponta para um título já cadastrado em `lib/data/books` — é dele que
   * saem capa em vídeo, alt e preço, como no resto da página. Fica fora de
   * `relatedBookSlugs` de propósito: aquele array alimenta "Também nesta
   * campanha", e a edição especial merece vitrine própria, não uma miniatura
   * na grade. */
  specialEdition: z
    .object({
      bookSlug: slug,
      kicker: z.string().min(1),
      headline: z.string().min(1),
      description: z.string().min(1),
      ctaLabel: z.string().min(1).default("Reservar exemplar"),
    })
    .optional(),
});
export type Campaign = z.infer<typeof campaignSchema>;

/** Banner de vídeo do Hero da Home — mudo/loop/autoplay, sem texto sobreposto. */
export const homeBannerSchema = z.object({
  slug,
  videoSrc: z.string().min(1),
  /** Opcional: recorte quadrado (1080x1080) do mesmo plano, usado no lugar de
   * `videoSrc` em telas mobile (abaixo do breakpoint `sm`). Sem ele, o hero
   * cai no vídeo widescreen também no mobile. */
  videoSrcMobile: z.string().min(1).optional(),
  /** Opcional: o mesmo `videoSrc` em HEVC (tag `hvc1`), mais nítido no mesmo
   * peso. Só é usado onde o navegador decodifica HEVC (`canPlayType`) —
   * nos demais, e no mobile, fica o `videoSrc` H.264 de sempre. */
  videoSrcHevc: z.string().min(1).optional(),
  /** Opcional: livro que o banner divulga, quando não é o do próprio `slug`
   * (dois banners do mesmo título). O banner herda o título e a visibilidade
   * desse livro — ver `lib/data/home-banners.ts`. */
  bookSlug: slug.optional(),
  /** Para onde o banner leva ao ser clicado (página do livro ou `/campanhas`). */
  href: z.string().min(1),
  /** Rótulo acessível do link no hero ("Ver <label>") — o título do livro,
   * ou um texto próprio no banner de chamada de campanha. */
  label: z.string().min(1),
});
export type HomeBanner = z.infer<typeof homeBannerSchema>;
