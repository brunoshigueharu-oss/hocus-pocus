"use client";

import { useLayoutEffect, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

const CONTROL_CLASS =
  "absolute z-10 flex size-11 items-center justify-center rounded-full border border-white/24 bg-white/8 text-white backdrop-blur-[10px] hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** O que entra na ordem de tabulação dentro do visualizador: os botões e o
 * vídeo com controles nativos. */
const FOCUSABLE_SELECTOR = "button, video[controls]";

type LightboxDialogProps = {
  /** O `<dialog>` — de quem usa, para poder fechá-lo antes de devolver o foco. */
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** Nome acessível do visualizador. */
  label: string;
  controlLabels: { close: string; previous: string; next: string };
  /** Esc, clique no fundo ou botão de fechar. Quem usa decide como sair
   * (com animação ou não) e desmonta o componente. */
  onRequestClose: () => void;
  /** Passa para o item anterior (-1) ou seguinte (1). Sem isso, sem setas. */
  onNavigate?: (delta: -1 | 1) => void;
  children: ReactNode;
};

/**
 * Casca de todo visualizador em tela cheia do site (fotos, vídeos): um
 * `<dialog>` modal nativo — que deixa o fundo inerte e o foco dentro —, com a
 * rolagem da página travada enquanto aberto, botão de fechar, setas e
 * navegação pelas setas do teclado. O conteúdo é de quem usa.
 */
export function LightboxDialog({
  dialogRef,
  label,
  controlLabels,
  onRequestClose,
  onNavigate,
  children,
}: LightboxDialogProps) {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const { overflow, paddingRight } = document.body.style;
    // Compensa a barra de rolagem que some, pra página não pular de largura.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    }
    dialog.showModal();

    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [dialogRef]);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "Tab") {
      const focusables = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (onNavigate && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      // O carrossel de onde o visualizador abriu também escuta as setas.
      event.stopPropagation();
      onNavigate(event.key === "ArrowLeft" ? -1 : 1);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-black/90 p-0 text-white backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      // O navegador pode fechar o modal sem passar por `cancel` (Esc sem
      // interação prévia na página): sem isto o componente ficaria montado,
      // com a rolagem travada, atrás de um diálogo já fechado. O teste de
      // `open` descarta o `close` atrasado de um fechar-e-reabrir (o efeito
      // acima roda duas vezes em desenvolvimento, no StrictMode).
      onClose={(event) => {
        if (!event.currentTarget.open) onRequestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <button
        autoFocus
        type="button"
        aria-label={controlLabels.close}
        onClick={onRequestClose}
        className={`${CONTROL_CLASS} right-4 top-4`}
      >
        <X aria-hidden="true" className="size-6" />
      </button>
      {onNavigate ? (
        <>
          <button
            type="button"
            aria-label={controlLabels.previous}
            onClick={() => onNavigate(-1)}
            className={`${CONTROL_CLASS} left-2 top-1/2 -translate-y-1/2 sm:left-6`}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={controlLabels.next}
            onClick={() => onNavigate(1)}
            className={`${CONTROL_CLASS} right-2 top-1/2 -translate-y-1/2 sm:right-6`}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </>
      ) : null}
      {children}
    </dialog>
  );
}
