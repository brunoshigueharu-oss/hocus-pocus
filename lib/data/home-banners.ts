import { getBookBySlugOrThrow } from "./books";
import { homeBannerInputSchema, type HomeBanner } from "./schemas";

/**
 * Banners de vídeo do Hero da Home, na ordem de exibição do carrossel — o
 * primeiro é o que aparece ao abrir o site. Banner `book` leva à página do
 * livro e herda o título dele; banner `link` (chamada de campanha) tem
 * destino e rótulo próprios.
 *
 * Vídeos: desktop em 2560×932 (H.264 + HEVC) a partir do master 3570×1300, e
 * mobile em 1080×1080 (H.264) a partir do master 1400×1400. Ao trocar um vídeo,
 * suba o sufixo (`-v2` → `-v3`): `/videos/*` vai com cache `immutable` (ver
 * `next.config.ts`), então o mesmo nome nunca chegaria a quem já visitou.
 *
 * Cada banner fica 4 s na tela; quem precisa de mais (arte com texto longo)
 * leva `autoplayDelayMs`.
 */
const RAW_HOME_BANNERS = [
  {
    // Campanha de lançamento: "A Hocus Pocus chegou!", frete grátis em todo o
    // site — por isso leva ao catálogo, não a /campanhas. Tem bem mais texto
    // que os outros, então fica 10 s na tela — duas voltas do vídeo de 5 s,
    // que fecha cada volta com o texto inteiro. O master mobile veio em
    // 700×700: o quadrado ficou nesse tamanho, sem ampliar.
    kind: "link",
    href: "/catalogo",
    label: "catálogo (frete grátis em todo o site)",
    videoSrc: "/videos/home/campanha-de-lancamento.mp4",
    videoSrcHevc: "/videos/home/campanha-de-lancamento.hevc.mp4",
    videoSrcMobile: "/videos/home/campanha-de-lancamento-square.mp4",
    autoplayDelayMs: 10_000,
  },
  {
    kind: "link",
    href: "/campanhas",
    label: "campanhas de novos quadrinhos",
    videoSrc: "/videos/home/chamada-novos-quadrinhos-v3.mp4",
    videoSrcHevc: "/videos/home/chamada-novos-quadrinhos-v3.hevc.mp4",
    videoSrcMobile: "/videos/home/chamada-novos-quadrinhos-v3-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "robo-de-madeira-atlas-cianus-art-edition",
    videoSrc: "/videos/home/robo-de-madeira-atlas-cianus-art-edition-v2.mp4",
    videoSrcHevc: "/videos/home/robo-de-madeira-atlas-cianus-art-edition-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/robo-de-madeira-atlas-cianus-art-edition-v2-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "os-contos-do-planta-caixa-de-reliquias",
    videoSrc: "/videos/home/os-contos-do-planta-caixa-de-reliquias-v2.mp4",
    videoSrcHevc: "/videos/home/os-contos-do-planta-caixa-de-reliquias-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/os-contos-do-planta-caixa-de-reliquias-v2-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "os-contos-do-planta-1",
    videoSrc: "/videos/home/os-contos-do-planta-1-v2.mp4",
    videoSrcHevc: "/videos/home/os-contos-do-planta-1-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/os-contos-do-planta-1-v2-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "os-contos-do-planta-2",
    videoSrc: "/videos/home/os-contos-do-planta-2-v2.mp4",
    videoSrcHevc: "/videos/home/os-contos-do-planta-2-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/os-contos-do-planta-2-v2-square.mp4",
  },
  {
    // Edição em inglês: ocupa o lugar de destaque no catálogo (a edição em
    // português, `um-bipede-entre-plantas`, está esgotada — ver nota em lib/data/books).
    kind: "book",
    bookSlug: "mr-plant-a-biped-among-plants",
    videoSrc: "/videos/home/mr-plant-a-biped-among-plants-v2.mp4",
    videoSrcHevc: "/videos/home/mr-plant-a-biped-among-plants-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/mr-plant-a-biped-among-plants-v2-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "necroplanta",
    videoSrc: "/videos/home/necroplanta-v4.mp4",
    videoSrcHevc: "/videos/home/necroplanta-v4.hevc.mp4",
    videoSrcMobile: "/videos/home/necroplanta-v4-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "robo-de-madeira-atlas-cianus",
    videoSrc: "/videos/home/robo-de-madeira-atlas-cianus-v2.mp4",
    videoSrcHevc: "/videos/home/robo-de-madeira-atlas-cianus-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/robo-de-madeira-atlas-cianus-v2-square.mp4",
  },
  {
    // Dois banners do mesmo livro (variantes lua e sol do Yanayag): cada um é
    // uma entrada, os dois levam à mesma página.
    kind: "book",
    bookSlug: "yanayag",
    videoSrc: "/videos/home/yanayag-lua-v2.mp4",
    videoSrcHevc: "/videos/home/yanayag-lua-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/yanayag-lua-v2-square.mp4",
  },
  {
    kind: "book",
    bookSlug: "yanayag",
    videoSrc: "/videos/home/yanayag-solar-v2.mp4",
    videoSrcHevc: "/videos/home/yanayag-solar-v2.hevc.mp4",
    videoSrcMobile: "/videos/home/yanayag-solar-v2-square.mp4",
  },
];

export const HOME_BANNERS: readonly HomeBanner[] = homeBannerInputSchema
  .array()
  // O `videoSrc` é a identidade do banner no carrossel (chave de render).
  .refine((banners) => new Set(banners.map((banner) => banner.videoSrc)).size === banners.length, {
    message: "Dois banners da Home com o mesmo videoSrc",
  })
  .parse(RAW_HOME_BANNERS)
  .flatMap((banner): HomeBanner[] => {
    const shared = {
      videoSrc: banner.videoSrc,
      videoSrcMobile: banner.videoSrcMobile,
      videoSrcHevc: banner.videoSrcHevc,
      autoplayDelayMs: banner.autoplayDelayMs,
    };
    if (banner.kind === "link") {
      return [{ ...shared, href: banner.href, label: banner.label }];
    }

    // Livro fora da vitrine geral (`unlisted` — ex. título só de campanha por
    // enquanto — ou `hidden`): some do carrossel sem precisar remover o
    // banner daqui.
    const book = getBookBySlugOrThrow(banner.bookSlug);
    return book.visibility === "catalog"
      ? [{ ...shared, href: `/catalogo/${book.slug}`, label: book.title }]
      : [];
  });
