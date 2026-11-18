"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useMember } from "@/lib/wix/member-context";
import type { AuthResult } from "@/lib/wix/members-auth";

import { VerifyEmailForm } from "../_components/verify-email-form";

type Step =
  | { name: "form" }
  | { name: "verify"; stateToken: string }
  | { name: "pending" };

const FORM_STEP: Step = { name: "form" };

type AuthFlowOptions = {
  /** Sessão criada e contexto de membro já atualizado — hora de navegar. */
  onEntered: () => void;
  /** Para onde a saída das etapas intermediárias leva. Sem isso, volta ao
   * formulário de origem. */
  onRestart?: () => void;
  restartLabel: string;
};

/**
 * O que acontece depois que a Wix responde a um login ou cadastro — entrar,
 * pedir o código de verificação do e-mail ou avisar da aprovação pendente.
 * Compartilhado pelos dois formulários: quem interrompe o cadastro antes de
 * digitar o código só reencontra essa etapa ao tentar entrar.
 *
 * `interstitial` é a tela da etapa intermediária, ou `null` enquanto o
 * formulário de origem deve aparecer.
 */
export function useAuthFlow({ onEntered, onRestart, restartLabel }: AuthFlowOptions): {
  advance: (result: AuthResult) => Promise<void>;
  interstitial: ReactNode;
} {
  const [step, setStep] = useState<Step>(FORM_STEP);
  const { refresh } = useMember();

  async function advance(result: AuthResult) {
    if (result.state === "SUCCESS") {
      await refresh();
      onEntered();
    } else if (result.state === "REQUIRE_EMAIL_VERIFICATION") {
      setStep({ name: "verify", stateToken: result.stateToken });
    } else {
      setStep({ name: "pending" });
    }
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
      advance,
      interstitial: (
        <VerifyEmailForm stateToken={step.stateToken} onVerified={advance} restartButton={restartButton} />
      ),
    };
  }

  if (step.name === "pending") {
    return {
      advance,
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

  return { advance, interstitial: null };
}
