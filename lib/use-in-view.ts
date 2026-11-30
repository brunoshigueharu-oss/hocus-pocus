import { useEffect, useEffectEvent, useState, type RefObject } from "react";

type InViewOptions = Pick<IntersectionObserverInit, "rootMargin" | "threshold"> & {
  /**
   * Avisado a cada troca, ainda dentro do callback do observer — antes de o
   * novo estado chegar a quem usa o hook. Serve para ler o DOM no instante
   * da transição: a `LazyVideo` registra se o vídeo estava pausado antes de
   * a saída da tela pausá-lo.
   */
  onChange?: (isInView: boolean) => void;
};

/**
 * Se `ref` está na tela agora (`isInView`) e se já esteve alguma vez
 * (`hasBeenInView`, que não volta atrás — serve para carregar mídia uma vez
 * só e não descartá-la quando o elemento sai de vista).
 *
 * Sem suporte a `IntersectionObserver` os dois viram `true`: o comportamento
 * certo é mostrar/carregar, nunca um conteúdo que não aparece.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { rootMargin, threshold, onChange }: InViewOptions = {},
): { isInView: boolean; hasBeenInView: boolean } {
  const [state, setState] = useState({ isInView: false, hasBeenInView: false });
  const handleChange = useEffectEvent((isInView: boolean) => onChange?.(isInView));

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      // O `rAF` é só pra não chamar setState direto no corpo do efeito.
      const frame = requestAnimationFrame(() => {
        handleChange(true);
        setState({ isInView: true, hasBeenInView: true });
      });
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        handleChange(entry.isIntersecting);
        setState((previous) => ({
          isInView: entry.isIntersecting,
          hasBeenInView: previous.hasBeenInView || entry.isIntersecting,
        }));
      },
      { rootMargin, threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold]);

  return state;
}
