// app/(auth)/login/_components/login-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormStatus } from "@/components/form-status";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { login } from "@/lib/wix/members-auth";
import { useAuthFlow } from "../../_lib/use-auth-flow";
import { loginSchema, type LoginInput } from "../_lib/login-schema";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  // Cadastro interrompido antes do código: o login é o único lugar onde a
  // pessoa reencontra essa etapa, então ela é concluída aqui mesmo.
  const { submit, result, interstitial } = useAuthFlow({
    getReturnTo: () => getSafeRedirect(redirectTo, window.location.origin, "/perfil"),
    restartLabel: "Voltar ao login",
    errorMessages: {
      invalidCredentials: "E-mail ou senha incorretos.",
      captchaRejected:
        "A Wix pediu uma verificação contra robôs que este formulário ainda não tem. Avise a editora.",
      loginInterrupted:
        "Seu navegador não deixou o site guardar a entrada. Saia da janela anônima ou libere os dados do site e tente de novo.",
      handoffFailed: "E-mail e senha conferem, mas não foi possível concluir a entrada agora. Tente de novo em instantes.",
    },
    fallbackError: "Não foi possível entrar. Tente novamente.",
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit({ email, password }: LoginInput) {
    return submit((returnTo) => login({ email, password, returnTo }));
  }

  if (interstitial) return interstitial;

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

        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="password">Senha</FieldLabel>
            <Link
              href="/esqueci-senha"
              className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Esqueci minha senha
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            {...register("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <div className="flex flex-wrap items-center gap-4">
          <Button
            type="submit"
            size="pill"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Entrando…" : "Entrar"}
          </Button>

          <FormStatus result={result} />
        </div>

        <p className="text-sm text-muted-foreground">
          Ainda não tem conta?{" "}
          <Link
            href="/cadastro"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Cadastre-se
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
