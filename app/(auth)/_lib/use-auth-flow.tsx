"use client";

import { useState, type ReactNode } from "react";

import type { FormResult } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { MemberAuthError, type AuthResult, type MemberAuthErrorCode } from "@/lib/wix/members-auth";

import { VerifyEmailForm } from "../_components/verify-email-form";

type Step =
  | { name: "form" }
  | { name: "verify"; stateToken: string }
  | { name: "pending" };

const FORM_STEP: Step = { name: "form" };

type AuthFlowOptions = {
  /** Caminho do site para onde levar a pessoa depois de entrar. Lido só no
   * envio, quando já há `window`. */
  getReturnTo: () => string;
  /** Para onde a saída das etapas intermediárias leva. Sem isso, volta ao
   * formulário de origem. */
  onRestart?: () => void;
  restartLabel: string;
  /** Mensagem para cada recusa da Wix que o formulário sabe explicar. */
  errorMessages: Partial<Record<MemberAuthErrorCode, string>>;
  /** Mensagem para qualquer outra falha do envio. */
  fallbackError: string;
};

/**
 * Envio de login ou cadastro e o que acontece depois que a Wix responde —
 * pedir o código de verificação do e-mail ou avisar da aprovação pendente.
 * Quando a Wix aceita a entrada, a página sai para a Wix e volta em
 * `/login/retorno`, que fecha o login: o envio não termina aqui.
 * Compartilhado pelos dois formulários: quem interrompe o cadastro antes de
 * digitar o código só reencontra essa etapa ao tentar entrar.
 *
 * `result` é o erro do último envio, para o `FormStatus` do formulário.
 * `interstitial` é a tela da etapa intermediária, ou `null` enquanto o
 * formulário de origem deve aparecer.
 */
export function useAuthFlow({
  getReturnTo,
  onRestart,
  restartLabel,
  errorMessages,
  fallbackError,
}: AuthFlowOptions): {
  /** `request` recebe o destino de `getReturnTo`, o mesmo que a etapa do
   * código usa depois. */
  submit: (request: (returnTo: string) => Promise<AuthResult>) => Promise<void>;
  result: FormResult | null;
  interstitial: ReactNode;
} {
  const [step, setStep] = useState<Step>(FORM_STEP);
  const [result, setResult] = useState<FormResult | null>(null);

  function advance(response: AuthResult) {
    if (response.state === "REQUIRE_EMAIL_VERIFICATION") {
      setStep({ name: "verify", stateToken: response.stateToken });
    } else {
      setStep({ name: "pending" });
    }
  }

  async function submit(request: (returnTo: string) => Promise<AuthResult>) {
    setResult(null);
    let response: AuthResult;
    try {
      response = await request(getReturnTo());
    } catch (error) {
      const message = error instanceof MemberAuthError ? errorMessages[error.code] : undefined;
      if (!message) console.error(error);
      setResult({ ok: false, message: message ?? fallbackError });
      return;
    }
    advance(response);
  }

  function handleRestart() {
    // Quem sai para outra página não volta ao formulário antes: ele piscaria
    // na tela até a navegação acontecer.
    if (onRestart) onRestart();
    else setStep(FORM_STEP);
  }

  const restartButton = (
    <Button type="button" variant="outline" size="lg" onClick={handleRestart} className="h-11 rounded-full px-7">
      {restartLabel}
    </Button>
  );

  let interstitial: ReactNode = null;
  if (step.name === "verify") {
    interstitial = (
      <VerifyEmailForm
        stateToken={step.stateToken}
        getReturnTo={getReturnTo}
        onVerified={advance}
        restartButton={restartButton}
      />
    );
  } else if (step.name === "pending") {
    interstitial = (
      <div className="flex flex-col items-start gap-4">
        <p role="status" className="text-sm text-muted-foreground">
          Seu cadastro está aguardando aprovação. Você poderá entrar assim que
          for aprovado.
        </p>
        {restartButton}
      </div>
    );
  }

  return { submit, result, interstitial };
}
