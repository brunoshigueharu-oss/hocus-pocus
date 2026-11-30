"use client";

import { useState, type ReactNode } from "react";

import type { FormResult } from "@/components/form-status";
import { Button } from "@/components/ui/button";
import { useMember } from "@/lib/wix/member-context";
import { MemberAuthError, type AuthResult, type MemberAuthErrorCode } from "@/lib/wix/members-auth";

import { VerifyEmailForm } from "../_components/verify-email-form";

type Step =
  | { name: "form" }
  | { name: "verify"; stateToken: string }
  | { name: "pending" };

const FORM_STEP: Step = { name: "form" };

type AuthFlowOptions = {
  /** Sessão criada e checagem do membro concluída — hora de navegar. */
  onEntered: () => void;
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
 * entrar, pedir o código de verificação do e-mail ou avisar da aprovação
 * pendente. Compartilhado pelos dois formulários: quem interrompe o cadastro
 * antes de digitar o código só reencontra essa etapa ao tentar entrar.
 *
 * `result` é o erro do último envio, para o `FormStatus` do formulário.
 * `interstitial` é a tela da etapa intermediária, ou `null` enquanto o
 * formulário de origem deve aparecer.
 */
export function useAuthFlow({
  onEntered,
  onRestart,
  restartLabel,
  errorMessages,
  fallbackError,
}: AuthFlowOptions): {
  submit: (request: () => Promise<AuthResult>) => Promise<void>;
  result: FormResult | null;
  interstitial: ReactNode;
} {
  const [step, setStep] = useState<Step>(FORM_STEP);
  const [result, setResult] = useState<FormResult | null>(null);
  const { refresh } = useMember();

  async function advance(response: AuthResult) {
    if (response.state === "SUCCESS") {
      // A sessão já está gravada: a pessoa entrou. `refresh` não rejeita —
      // se a checagem do membro falhar, o status fica `error` e o cabeçalho
      // se acerta depois, mas o formulário não diz que o login falhou.
      await refresh();
      onEntered();
    } else if (response.state === "REQUIRE_EMAIL_VERIFICATION") {
      setStep({ name: "verify", stateToken: response.stateToken });
    } else {
      setStep({ name: "pending" });
    }
  }

  async function submit(request: () => Promise<AuthResult>) {
    setResult(null);
    let response: AuthResult;
    try {
      response = await request();
    } catch (error) {
      const message = error instanceof MemberAuthError ? errorMessages[error.code] : undefined;
      if (!message) console.error(error);
      setResult({ ok: false, message: message ?? fallbackError });
      return;
    }
    await advance(response);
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

  if (step.name === "verify") {
    return {
      submit,
      result,
      interstitial: (
        <VerifyEmailForm stateToken={step.stateToken} onVerified={advance} restartButton={restartButton} />
      ),
    };
  }

  if (step.name === "pending") {
    return {
      submit,
      result,
      interstitial: (
        <div className="flex flex-col items-start gap-4">
          <p role="status" className="text-sm text-muted-foreground">
            Seu cadastro está aguardando aprovação. Você poderá entrar assim que
            for aprovado.
          </p>
          {restartButton}
        </div>
      ),
    };
  }

  return { submit, result, interstitial: null };
}
