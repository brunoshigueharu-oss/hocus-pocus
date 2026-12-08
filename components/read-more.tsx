"use client";

import { useId, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Duração da abertura, em ms — a mesma das classes `duration-350` abaixo. */
const TOGGLE_DURATION_MS = 350;
/** Folga para o último quadro da transição entrar na compensação do scroll. */
const SETTLE_MARGIN_MS = 60;

type ReadMoreProps = {
  /** De que texto é o botão: a página tem vários, e "Leia mais" sozinho não
   * distingue um do outro para quem usa leitor de tela. */
  label: string;
  /** O trecho que fica recolhido. */
  children: ReactNode;
  className?: string;
};

/**
 * Trecho recolhido atrás de um "Leia mais". Recebe só o que fica escondido — o
 * começo do texto é de quem usa, então o corte cai entre blocos e nunca no
 * meio de uma frase (para cortar por linhas, ver `BookSynopsis`). O botão tem a
 * mesma cara do da sinopse: para o leitor, é o mesmo "Leia mais".
 *
 * A altura abre por `grid-template-rows` (0fr → 1fr), que anima até o tamanho
 * real do conteúdo sem medir nada; o texto sobe alguns pixels junto, para
 * parecer desdobrado e não revelado por um corte. Recolhido ele fica `inert`:
 * está no HTML (busca, impressão), mas fora da leitura e da tabulação. Sem
 * JavaScript aparece inteiro, sem o botão.
 */
export function ReadMore({ label, children, className }: ReadMoreProps) {
  const contentId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function handleToggle() {
    const content = contentRef.current;
    const button = buttonRef.current;
    // Com o começo do texto já fora da tela, recolher puxaria a página e
    // deixaria o leitor no meio de outra seção.
    if (isExpanded && content && button && content.getBoundingClientRect().top < 0) {
      holdInPlace(button);
    }
    setIsExpanded((previous) => !previous);
  }

  const text = isExpanded ? "Leia menos" : "Leia mais";

  return (
    <div className={cn("[overflow-anchor:none]", className)}>
      <div
        ref={contentRef}
        id={contentId}
        inert={!isExpanded}
        className={cn(
          "grid transition-[grid-template-rows] duration-350 ease-in-out print:grid-rows-[1fr] [@media(scripting:none)]:grid-rows-[1fr]",
          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "transition-[opacity,translate] duration-350 ease-in-out print:translate-y-0 print:opacity-100 [@media(scripting:none)]:translate-y-0 [@media(scripting:none)]:opacity-100",
              isExpanded ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0",
            )}
          >
            {children}
          </div>
        </div>
      </div>

      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isExpanded}
        aria-controls={contentId}
        aria-label={`${text}: ${label}`}
        className="inline-flex min-h-11 items-center rounded-sm font-sans text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary print:hidden [@media(scripting:none)]:hidden"
      >
        {text}
      </button>
    </div>
  );
}

/** Mantém o elemento na mesma altura da tela enquanto o trecho acima dele
 * encolhe, rolando a página o tanto que sumiu a cada quadro. */
function holdInPlace(element: HTMLElement) {
  const top = element.getBoundingClientRect().top;
  const end = performance.now() + TOGGLE_DURATION_MS + SETTLE_MARGIN_MS;

  function step(now: number) {
    window.scrollBy({ top: element.getBoundingClientRect().top - top, behavior: "instant" });
    if (now < end) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
