import type { BookInput } from "../schemas";
import { ALCATENA_E_MAZZITELLI } from "./shared";

export const yanayagNoite = {
  // Variante de capa do Yanayag — mesma obra, tiragem limitada com a lua em
  // vermelho no lugar do dourado. Existe como título próprio só para ter
  // slug de carrinho (`AddToCartButton` resolve por `BOOKS_BY_SLUG`, que
  // não filtra por `published`); a vitrine dela é a seção "Edição Noite" de
  // `/campanhas`, e por isso `published: false` — sem página em
  // `/catalogo/yanayag-noite` enquanto a editora não fechar a edição.
  slug: "yanayag-noite",
  title: "Yanayag: Edição Noite",
  subtitle: "Edição limitada",
  published: false,
  catalogVisible: false,
  universeSlug: "yanayag",
  author: ALCATENA_E_MAZZITELLI,
  coverAlt:
    "Capa da Edição Noite de Yanayag: o bruxo sentado no cubo de símbolos diante de uma lua vermelha",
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
    // de `BACK livros`. Quem decide a frente neste título é a campanha, que
    // descreve a lua vermelha como a capa desta tiragem — inverter as duas
    // obrigaria a reescrever `coverAlt` aqui e o texto de `specialEdition`
    // em lib/data/campaigns.ts.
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
  // aqui é a faixa própria desta edição, que a seção "Edição Noite" de
  // `/campanhas` mostra antes do exemplar.
  videoBannerSrc: "/videos/faixas/yanayag-noite-v2.mp4",
  // ATENÇÃO: espelha o preço da edição padrão enquanto a editora não
  // confirma o valor da tiragem limitada. A seção da campanha não exibe
  // preço justamente por isso — substituir antes de abrir a venda.
  price: { amount: 11999, currency: "BRL" },
} satisfies BookInput;
