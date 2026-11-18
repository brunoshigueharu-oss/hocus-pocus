"use client";

import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, type FormResult } from "@/components/form-status";
import { verifyEmail, type AuthResult } from "@/lib/wix/members-auth";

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

type VerifyEmailFormProps = {
  /** Token devolvido pelo Wix junto com `REQUIRE_EMAIL_VERIFICATION`. */
  stateToken: string;
  /** E-mail confirmado — o resultado diz se já há sessão ou se o cadastro
   * ainda depende de aprovação. */
  onVerified: (result: AuthResult) => Promise<void>;
  /** Saída quando o código não serve mais (expirado). */
  restartButton: ReactNode;
};

/** Etapa de código de verificação de e-mail — ver `useAuthFlow`. */
export function VerifyEmailForm({ stateToken, onVerified, restartButton }: VerifyEmailFormProps) {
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
      const response = await verifyEmail(code, stateToken);
      if (response.state === "REQUIRE_EMAIL_VERIFICATION") {
        setResult(INVALID_CODE);
        return;
      }
      await onVerified(response);
    } catch (error) {
      console.error(error);
      setResult(INVALID_CODE);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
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
          <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-full px-7">
            {isSubmitting ? "Confirmando…" : "Confirmar"}
          </Button>
          {restartButton}
        </div>
        <FormStatus result={result} />
      </FieldGroup>
    </form>
  );
}
