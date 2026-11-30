"use client";

import { useRef, useState, type ComponentPropsWithoutRef, type Ref } from "react";

import { useInView } from "@/lib/use-in-view";
import { usePlayback } from "@/lib/use-playback";

type LazyVideoProps = Omit<ComponentPropsWithoutRef<"video">, "src" | "preload"> & {
  src: string;
  /**
   * Quanto antes da borda da tela o vídeo começa a carregar. O padrão dá
   * meia dobra de antecedência: o arquivo chega antes do usuário rolar até
   * ele, sem entrar na disputa de banda do carregamento inicial.
   */
  rootMargin?: string;
  /** `video-banner.tsx` usa a ref para o botão de pausar. */
  ref?: Ref<HTMLVideoElement>;
};

/**
 * `<video>` que só busca o arquivo quando chega perto da tela, e que pausa
 * quando sai dela.
 *
 * Existe porque uma página de livro referencia até 17 vídeos. Com `src` no
 * HTML e `autoPlay`, o navegador tentava baixar todos de uma vez — 175 MB
 * disputando a mesma banda, e a faixa do topo (a única visível) ficava
 * esperando a fila. Aqui o `src` só entra no DOM quando o elemento chega
 * perto da tela (`useInView`), então a ordem de download passa a ser a ordem
 * em que o usuário realmente rola a página.
 *
 * O pause fora da tela é pelo mesmo motivo do lado da CPU: dezoito loops
 * decodificando ao mesmo tempo travam o scroll em máquina modesta.
 *
 * O `autoPlay` recebido NÃO é repassado ao elemento: se fosse, o navegador
 * dispararia o play sozinho assim que o `src` entrasse no DOM, por fora da
 * regra abaixo (a escolha de quem pausou). Quem manda no play aqui é o
 * componente (`usePlayback`).
 *
 * `prefers-reduced-motion` NÃO segura o vídeo, de propósito: com o play
 * suspenso a faixa ficava em branco (`preload="none"`, sem poster) em toda
 * máquina com as animações do sistema desligadas — caso comum em computador
 * de laboratório. Os vídeos do site tocam sempre.
 *
 * Para o vídeo do topo da página (hero), NÃO use este componente — ele é o
 * LCP e deve começar a baixar no primeiro byte do HTML.
 */
export function LazyVideo({
  src,
  rootMargin = "50%",
  ref,
  autoPlay = false,
  ...props
}: LazyVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Se o vídeo saiu da tela já pausado — pelo botão de pausa de
  // `video-banner.tsx` —, voltar a ela não dá play por cima dessa escolha.
  const [isPausedByViewer, setIsPausedByViewer] = useState(false);

  const { isInView, hasBeenInView } = useInView(videoRef, {
    rootMargin,
    // A ordem importa: a escolha é lida aqui, no instante da saída, ANTES do
    // pause que a própria saída provoca (`usePlayback` abaixo) — depois dele
    // `paused` seria sempre true.
    onChange: (isEntering) => {
      const video = videoRef.current;
      // `currentSrc` vazio = ainda não carregou, e aí `paused` é true por
      // falta de arquivo, não por escolha de ninguém. Ler isso como pausa de
      // quem assiste faria o vídeo nunca tocar.
      if (isEntering || !video?.currentSrc) return;
      setIsPausedByViewer(video.paused);
    },
  });

  // `src` e play entram no mesmo render: quando o efeito de `usePlayback`
  // pede o play da primeira aparição, o arquivo já está no elemento.
  usePlayback(videoRef, autoPlay && isInView && !isPausedByViewer);

  // O observer precisa do nó aqui dentro e quem chama pode precisar dele
  // fora, então o `ref` do DOM é sempre o interno e o externo é preenchido
  // a partir dele.
  function attachRef(node: HTMLVideoElement | null) {
    videoRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  return (
    <video
      ref={attachRef}
      // `preload="none"` vale enquanto não há `src`: impede que o navegador
      // gaste conexão com metadados de um vídeo que talvez nunca apareça.
      preload="none"
      src={hasBeenInView ? src : undefined}
      {...props}
    />
  );
}
