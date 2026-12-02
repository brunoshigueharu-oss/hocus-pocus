"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus, type FormResult } from "@/components/form-status";
import { sendPasswordResetEmail } from "@/lib/wix/members-auth";
import { esqueciSenhaSchema, type EsqueciSenhaInput } from "../_lib/esqueci-senha-schema";

/** A mesma resposta para pedido aceito e para conta inexistente: não revela se
 * o e-mail tem cadastro (`sendPasswordResetEmail` já engole as recusas que
 * dependem da conta). */
const REQUEST_ACCEPTED: FormResult = {
  ok: true,
  message: "Se esse e-mail tiver cadastro, enviamos um link para redefinir a senha.",
};

const REQUEST_FAILED: FormResult = {
  ok: false,
  message: "Não foi possível concluir o pedido agora. Tente novamente em instantes.",
};

export function EsqueciSenhaForm() {
  const [result, setResult] = useState<FormResult | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EsqueciSenhaInput>({
    resolver: zodResolver(esqueciSenhaSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit({ email }: EsqueciSenhaInput) {
    // Limpa o resultado anterior: uma confirmação antiga não pode ficar na
    // tela enquanto o novo pedido ainda não terminou.
    setResult(null);
    try {
      await sendPasswordResetEmail(email, `${window.location.origin}/atualizar-senha`);
      setResult(REQUEST_ACCEPTED);
    } catch (error) {
      console.error(error);
      setResult(REQUEST_FAILED);
    }
  }

  return (
    // `method="post"`: num envio antes de o JavaScript carregar, os campos vão
    // no corpo do pedido, e não no endereço da página (histórico, logs).
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            aria-invalid={errors.email ? true : undefined}
            {...register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 rounded-full px-7">
            {isSubmitting ? "Enviando…" : "Enviar link"}
          </Button>
          <FormStatus result={result} />
        </div>
      </FieldGroup>
    </form>
  );
}
