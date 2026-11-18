/** Media query de quem pediu menos movimento ao sistema. */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Anima `element` com a Web Animations API — a menos que o usuário tenha
 * pedido menos movimento, caso em que devolve `null` sem animar. Se a
 * preferência for ligada no meio da animação, ela pula direto para o fim.
 */
export function animateUnlessReducedMotion(
  element: HTMLElement,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  const preference = window.matchMedia(REDUCED_MOTION_QUERY);
  if (preference.matches || typeof element.animate !== "function") return null;

  const animation = element.animate(keyframes, options);
  const finishIfReduced = () => {
    if (preference.matches) animation.finish();
  };
  const stopListening = () => preference.removeEventListener("change", finishIfReduced);
  preference.addEventListener("change", finishIfReduced);
  // `finished` rejeita quando a animação é cancelada — nos dois casos acabou.
  animation.finished.then(stopListening, stopListening);
  return animation;
}
