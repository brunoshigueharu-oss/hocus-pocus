import { useEffect, useState, type RefObject } from "react";

type InViewOptions = Pick<IntersectionObserverInit, "rootMargin" | "threshold">;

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
  { rootMargin, threshold }: InViewOptions = {},
): { isInView: boolean; hasBeenInView: boolean } {
  const [state, setState] = useState({ isInView: false, hasBeenInView: false });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      // O `rAF` é só pra não chamar setState direto no corpo do efeito.
      const frame = requestAnimationFrame(() => setState({ isInView: true, hasBeenInView: true }));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      ([entry]) =>
        setState((previous) => ({
          isInView: entry.isIntersecting,
          hasBeenInView: previous.hasBeenInView || entry.isIntersecting,
        })),
      { rootMargin, threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold]);

  return state;
}
