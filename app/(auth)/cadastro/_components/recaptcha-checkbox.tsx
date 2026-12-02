"use client";

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";

import { FieldError } from "@/components/ui/field";
import { WIX_RECAPTCHA_SITE_KEY } from "@/lib/wix/config";
import { loadRecaptcha } from "../_lib/load-recaptcha";

/** Largura da caixa normal do Google. Em tela mais estreita só cabe a compacta. */
const NORMAL_WIDGET_WIDTH_PX = 304;

const LOAD_FAILURE = {
  message:
    "A verificação contra robôs não carregou. Confira sua internet ou o bloqueador de anúncios e recarregue a página.",
};

export type RecaptchaHandle = {
  /** Desmarca a caixa: o token vale para um envio só. */
  reset: () => void;
  focus: () => void;
};

type RecaptchaCheckboxProps = {
  /** Token da caixa marcada, ou `""` quando ele deixa de valer. */
  onTokenChange: (token: string) => void;
  /** Erro de validação do formulário. Dá lugar ao aviso de que a caixa não
   * carregou: não adianta pedir para marcar o que não aparece. */
  error?: { message?: string };
  ref?: Ref<RecaptchaHandle>;
};

/** Caixa "Não sou um robô" que a Wix exige na inscrição (ver `register`). */
export function RecaptchaCheckbox({ onTokenChange, error, ref }: RecaptchaCheckboxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const resetWidgetRef = useRef<(() => void) | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const emitToken = useEffectEvent((token: string) => onTokenChange(token));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let isMounted = true;

    loadRecaptcha()
      .then((api) => {
        if (!isMounted) return;
        // O Google recusa desenhar duas vezes no mesmo elemento: cada montagem
        // usa um filho novo.
        const target = document.createElement("div");
        container.replaceChildren(target);
        const widgetId = api.render(target, {
          sitekey: WIX_RECAPTCHA_SITE_KEY,
          size: container.clientWidth < NORMAL_WIDGET_WIDTH_PX ? "compact" : "normal",
          callback: (token) => {
            setHasFailed(false);
            emitToken(token);
          },
          "expired-callback": () => emitToken(""),
          "error-callback": () => {
            setHasFailed(true);
            emitToken("");
          },
        });
        resetWidgetRef.current = () => api.reset(widgetId);
      })
      .catch((loadError: unknown) => {
        console.error(loadError);
        if (isMounted) setHasFailed(true);
      });

    return () => {
      isMounted = false;
      resetWidgetRef.current = null;
      container.replaceChildren();
    };
  }, []);

  useImperativeHandle(ref, () => ({
    reset: () => resetWidgetRef.current?.(),
    // A caixa vive num iframe do Google: o foco entra nele e o Tab chega nela.
    focus: () => containerRef.current?.querySelector("iframe")?.focus(),
  }));

  return (
    <>
      {/* Altura reservada para o formulário não pular quando a caixa aparece. */}
      <div ref={containerRef} className="min-h-20" />
      <FieldError errors={[hasFailed ? LOAD_FAILURE : error]} />
    </>
  );
}
