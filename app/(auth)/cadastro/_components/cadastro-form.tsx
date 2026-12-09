"use client";

import { useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors } from "react-hook-form";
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
import { register as wixRegister } from "@/lib/wix/members-auth";
import { useAuthFlow } from "../../_lib/use-auth-flow";
import { cadastroSchema, type CadastroInput } from "../_lib/cadastro-schema";
import { RecaptchaCheckbox, type RecaptchaHandle } from "./recaptcha-checkbox";

/** Depois de criar a conta, a pessoa cai no perfil. */
const PROFILE_PATH = "/perfil";

export function CadastroForm() {
  const router = useRouter();
  const captchaRef = useRef<RecaptchaHandle>(null);
  const { submit, result, interstitial } = useAuthFlow({
    getReturnTo: () => PROFILE_PATH,
    // O login retoma a verificação de um cadastro que ficou pela metade.
    onRestart: () => router.push("/login"),
    restartLabel: "Ir para o login",
    errorMessages: {
      emailAlreadyExists:
        "Este e-mail já tem cadastro. Entre com ele; se faltar confirmar o e-mail, você conclui por lá.",
      captchaRejected: "A verificação contra robôs não valeu. Marque a caixa de novo e tente outra vez.",
      loginInterrupted:
        "Sua conta foi criada, mas o navegador não deixou concluir a entrada. Libere os dados do site e entre pelo login.",
      handoffFailed: "Sua conta foi criada, mas não foi possível concluir a entrada agora. Entre pelo login.",
    },
    fallbackError: "Não foi possível criar sua conta. Tente novamente.",
  });

  const {
    register: registerField,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CadastroInput>({
    resolver: zodResolver(cadastroSchema),
    defaultValues: { name: "", email: "", password: "", captchaToken: "" },
  });

  function handleCaptchaToken(token: string) {
    // Marcar a caixa apaga o aviso de que ela faltava; desmarcá-la não acusa
    // nada antes do próximo envio.
    setValue("captchaToken", token, { shouldValidate: token !== "" });
  }

  async function onSubmit({ name, email, password, captchaToken }: CadastroInput) {
    await submit((returnTo) =>
      wixRegister({ email, password, captchaToken, profile: { nickname: name }, returnTo }),
    );
    // Aceito ou recusado, o token já foi gasto.
    setValue("captchaToken", "");
    captchaRef.current?.reset();
  }

  // Os outros campos o React Hook Form foca sozinho; a caixa não é um input.
  function handleInvalid(invalidFields: FieldErrors<CadastroInput>) {
    const isOnlyCaptchaMissing =
      invalidFields.captchaToken !== undefined && Object.keys(invalidFields).length === 1;
    if (isOnlyCaptchaMissing) captchaRef.current?.focus();
  }

  // `handleSubmit(onSubmit)` direto no JSX leria o ref durante o render.
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    return handleSubmit(onSubmit, handleInvalid)(event);
  }

  if (interstitial) return interstitial;

  return (
    // `method="post"`: num envio antes de o JavaScript carregar, os campos vão
    // no corpo do pedido, e não no endereço da página (histórico, logs).
    <form method="post" onSubmit={handleFormSubmit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Nome</FieldLabel>
          <Input id="name" autoComplete="name" aria-invalid={errors.name ? true : undefined} {...registerField("name")} />
          <FieldError errors={[errors.name]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            aria-invalid={errors.email ? true : undefined}
            {...registerField("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            {...registerField("password")}
          />
          <FieldError errors={[errors.password]} />
        </Field>

        <Field aria-label="Verificação contra robôs">
          <RecaptchaCheckbox
            ref={captchaRef}
            onTokenChange={handleCaptchaToken}
            error={errors.captchaToken}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="pill" disabled={isSubmitting}>
            {isSubmitting ? "Criando conta…" : "Criar conta"}
          </Button>
          <FormStatus result={result} />
        </div>

        <p className="text-sm text-muted-foreground">
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Entrar
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
