import { useEffect, type RefObject, type SyntheticEvent } from "react";

/**
 * Leva a capa que não toca sozinha até um quadro decodificável — parado no
 * frame 0, o navegador mostra o vídeo como um retângulo preto/vazio.
 *
 * Devolve o `onLoadedMetadata` do `<video>` e cobre também o vídeo já em
 * cache do navegador: nesse caso o evento nativo `loadedmetadata` dispara
 * assim que a tag é parseada, antes de a hidratação anexar o handler — o
 * evento se perde e a capa trava no frame 0. Na montagem, se o `readyState`
 * já indica metadata carregado, o frame é aplicado direto, sem depender do
 * evento.
 */
export function useRestFrame(
  ref: RefObject<HTMLVideoElement | null>,
  time: number,
): (event: SyntheticEvent<HTMLVideoElement>) => void {
  useEffect(() => {
    const video = ref.current;
    if (video && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      video.currentTime = time;
    }
  }, [ref, time]);

  return function handleLoadedMetadata(event) {
    event.currentTarget.currentTime = time;
  };
}
