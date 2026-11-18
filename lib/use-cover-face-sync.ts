import { useEffect, useState, type RefObject } from "react";

import { getBackVideoSyncTime, getLoopDistance } from "./cover-video-frame";

// Um quadro dos renders de capa (24 fps): a folga abaixo da qual frente e
// verso já estão na mesma pose e não vale seek nenhum.
const FRAME_DURATION = 1 / 24;

// Teto de espera pelo seek que alinha as duas faces. Os arquivos têm keyframe
// a cada 0,5 s, então o seek normal resolve em bem menos que isso — o limite
// é só para a troca nunca ficar pendurada.
const SYNC_TIMEOUT_MS = 300;

type CoverFaceSyncOptions = {
  /** O verso já tem frame decodificado (`loadeddata`). */
  isBackReady: boolean;
  /** Face pedida por quem envolve a capa. */
  showBack: boolean;
  /** `coverVideo.back.phase` do título. */
  phase: number | undefined;
};

/**
 * Qual face da capa está de fato à mostra.
 *
 * Frente e verso saem do mesmo render de 200 frames: no mesmo `currentTime`
 * o livro está na mesma pose do giro — ou meia volta adiante, nos títulos
 * que declaram `coverVideo.back.phase` porque o verso foi rendido girando para o
 * outro lado. Só que cada
 * <video> toca por conta própria — e o do verso só é montado no primeiro
 * clique, começando do zero enquanto a frente já está em qualquer ponto do
 * loop de 8 s. Cruzar a opacidade assim trocava duas poses sem relação: o
 * livro saltava de ângulo no meio da virada em vez de trocar de face.
 *
 * Então, a cada troca, o vídeo que entra é levado ao tempo do que sai e a
 * opacidade só cruza depois do `seeked` — com o frame certo já decodificado,
 * não o keyframe anterior. O alinhamento que importa é o do primeiro
 * clique; depois dele os dois loops seguem juntos sozinhos (medido: 0,4 ms
 * de deriva em 3 s). Realinhar nos dois sentidos é garantia barata, já que
 * nada obriga dois <video> independentes a continuarem assim.
 *
 * Por isso o retorno não é o `showBack` cru: a face nova só entra depois de
 * alinhada com a que sai — e nunca antes de o verso ter frame decodificado,
 * senão a troca mostraria o retângulo preto do vídeo ainda vazio.
 */
export function useCoverFaceSync(
  frontRef: RefObject<HTMLVideoElement | null>,
  backRef: RefObject<HTMLVideoElement | null>,
  { isBackReady, showBack, phase }: CoverFaceSyncOptions,
): boolean {
  const [isShowingBack, setIsShowingBack] = useState(false);

  useEffect(() => {
    const front = frontRef.current;
    const back = backRef.current;
    if (!front || !back || !isBackReady) return;

    const entering = showBack ? back : front;
    const leaving = showBack ? front : back;
    const reveal = () => setIsShowingBack(showBack);
    const target = getBackVideoSyncTime(leaving.currentTime, entering.duration, phase, showBack);

    // Menos de um quadro (1/24 s) de diferença já é a mesma pose na tela, e
    // seek nenhum: navegador não dispara `seeked` para um tempo que já é o
    // atual, e a troca ficaria esperando um evento que não vem.
    if (getLoopDistance(entering.currentTime, target, entering.duration) < FRAME_DURATION) {
      reveal();
      return;
    }

    entering.addEventListener("seeked", reveal, { once: true });
    // Rede de segurança para o seek que não completa (vídeo ainda enchendo o
    // buffer): virar com a pose desalinhada incomoda menos que um botão que
    // parece não fazer nada.
    const fallback = window.setTimeout(reveal, SYNC_TIMEOUT_MS);
    entering.currentTime = target;

    return () => {
      entering.removeEventListener("seeked", reveal);
      window.clearTimeout(fallback);
    };
  }, [frontRef, backRef, phase, isBackReady, showBack]);

  return isShowingBack;
}
