"use client";

import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, type FormResult } from "@/components/form-status";
import { isTransientWixFailure } from "@/lib/wix/client";
import { MemberAuthError, verifyEmail, type AuthResult } from "@/lib/wix/members-auth";

const CODE_LENGTH = 6;

const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(new RegExp(`^\\d{${CODE_LENGTH}}$`), `Informe o código de ${CODE_LENGTH} dígitos.`),
});

type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

const INVALID_CODE: FormResult = {
  ok: false,
  message: "Código inválido ou expirado. Confira e tente novamente.",
};

/** Sem resposta da Wix (rede, instabilidade): nada se sabe sobre o código. */
const CHECK_FAILED: FormResult = {
  ok: false,
  message: "Não foi possível conferir o código agora. Tente novamente em instantes.",
};

const STORAGE_BLOCKED: FormResult = {
  ok: false,
  message:
    "E-mail confirmado, mas o navegador não deixou concluir a entrada. Libere os dados do site e entre pelo login.",
};

const HANDOFF_FAILED: FormResult = {
  ok: false,
  message: "E-mail confirmado, mas não foi possível concluir a entrada agora. Entre pelo login.",
};

function getFailureResult(error: unknown): FormResult {
  // Nestes dois o código já foi aceito: dizer que ele é inválido confundiria.
  if (error instanceof MemberAuthError && error.code === "loginInterrupted") return STORAGE_BLOCKED;
  if (error instanceof MemberAuthError && error.code === "handoffFailed") return HANDOFF_FAILED;
  return isTransientWixFailure(error) ? CHECK_FAILED : INVALID_CODE;
}

type VerifyEmailFormProps = {
  /** Token devolvido pelo Wix junto com `REQUIRE_EMAIL_VERIFICATION`. */
  stateToken: string;
  /** Caminho do site para onde levar a pessoa depois de entrar. */
  getReturnTo: () => string;
  /** E-mail confirmado, mas o cadastro ainda depende de algo (aprovação).
   * Quando a Wix aceita a entrada, a página sai para a Wix e isto não roda. */
  onVerified: (result: AuthResult) => void;
  /** Saída quando o código não serve mais (expirado). */
  restartButton: ReactNode;
};

/** Etapa de código de verificação de e-mail — ver `useAuthFlow`. */
export function VerifyEmailForm({ stateToken, getReturnTo, onVerified, restartButton }: VerifyEmailFormProps) {
  const [result, setResult] = useState<FormResult | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: "" },
  });

  async function onSubmit({ code }: VerifyEmailInput) {
    setResult(null);
    try {
      const response = await verifyEmail(code, stateToken, getReturnTo());
      if (response.state === "REQUIRE_EMAIL_VERIFICATION") {
        setResult(INVALID_CODE);
        return;
      }
      onVerified(response);
    } catch (error) {
      console.error(error);
      setResult(getFailureResult(error));
    }
  }

  return (
    // `method="post"`: num envio antes de o JavaScript carregar, os campos vão
    // no corpo do pedido, e não no endereço da página (histórico, logs).
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="code">Código de verificação</FieldLabel>
          <p className="text-sm text-muted-foreground">
            Enviamos um código de {CODE_LENGTH} dígitos para o seu e-mail.
          </p>
          <Input
            id="code"
            inputMode="numeric"
            maxLength={CODE_LENGTH}
            autoComplete="one-time-code"
            aria-invalid={errors.code ? true : undefined}
            {...register("code")}
          />
          <FieldError errors={[errors.code]} />
        </Field>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="pill" disabled={isSubmitting}>
            {isSubmitting ? "Confirmando…" : "Confirmar"}
          </Button>
          {restartButton}
        </div>
        <FormStatus result={result} />
      </FieldGroup>
    </form>
  );
}
