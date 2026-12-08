import type { BookInput } from "../schemas";
import { ALCATENA_E_MAZZITELLI } from "./shared";

export const yanayagNoite = {
  // A Capa da Lua ("Especial dos Editores"): variante de capa do Yanayag, a
  // mesma obra numa tiragem de 400 exemplares numerados, com a lua no lugar do
  // sol. O nome antigo, "Edição Noite", ficou no slug e nos nomes de arquivo —
  // o slug é a identidade do item no carrinho de quem já o adicionou. Existe
  // como título próprio só para ter item de carrinho (o catálogo do carrinho
  // inclui títulos `hidden`); a vitrine dela é a seção da edição especial de
  // `/campanhas`, e por isso `hidden` — sem página em `/catalogo/yanayag-noite`.
  slug: "yanayag-noite",
  title: "Yanayag: Capa da Lua",
  subtitle: "Especial dos Editores",
  visibility: "hidden",
  status: "pre-venda",
  universeSlug: "yanayag",
  author: ALCATENA_E_MAZZITELLI,
  coverAlt:
    "Capa da Lua de Yanayag: o bruxo sentado no cubo de símbolos diante de uma lua vermelha",
  coverTone: "forest",
  coverVideo: {
    src: "/videos/livros/yanayag-noite.mp4",
    // Mesmo render (992×1216, 200 frames) da edição padrão — reaproveita o
    // enquadramento calibrado lá.
    scale: 1.4,
    // Capa dupla, como na edição padrão: a lua vermelha de um lado, a lua
    // branca do outro — é a "CAPA DUPLA DA LUA" que a faixa da home anuncia.
    // O render do verso não espelha o livro, porque as duas faces são capa.
    //
    // O fornecedor arquiva ao contrário do que está aqui: a lua branca vem de
    // `Hocus Pocus Arquivos/Videos Render` (a pasta das frentes) e a vermelha
    // de `BACK livros`. A frente deste título é a vermelha — trocar as duas
    // obrigaria a reescrever o `coverAlt` acima.
    //
    // Mesma diferença de passada da edição padrão (ver a nota lá), só que
    // invertida em ambos os eixos — aqui é a frente que saiu da passada dos
    // versos. O livro fica *maior* no verso (1,046 da altura e 1,045 da
    // largura da frente) e 0,58% da altura do quadro mais *alto*, então os
    // dois ajustes entram com o sinal trocado em relação à edição padrão. O
    // `coverVideo.back.phase` não: o giro espelhado é o mesmo caso da edição padrão
    // (ver a nota lá) e meia volta é meia volta para qualquer lado.
    back: {
      src: "/videos/livros/verso/yanayag-noite.mp4",
      scale: 0.957,
      offsetY: 0.58,
      phase: 0.5,
    },
  },
  // Mesmo arquivo que a edição padrão usa como variante noturna da faixa
  // dela (`videoBannerNightSrc`, acima): lá é o outro lado de um botão,
  // aqui é a faixa própria desta edição, que a seção da edição especial de
  // `/campanhas` mostra antes do exemplar.
  videoBannerSrc: "/videos/faixas/yanayag-noite-v2.mp4",
  // O valor cobrado é o do produto na Wix: mudou aqui, mudar lá. É lá também
  // que a tiragem de 400 vira limite de venda (estoque do produto).
  price: { amount: 16990, currency: "BRL" },
  originalPrice: { amount: 20990, currency: "BRL" },
  freeShipping: true,
  wixProductId: "86210da1-2e87-46ed-81fe-5e5d7a89a031",
} satisfies BookInput;
