"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { cn } from "@/lib/utils";
import { isMember } from "@/lib/wix/client";
import { useMember } from "@/lib/wix/member-context";
import { finishLoginAtWix, type LoginReturnParams } from "@/lib/wix/members-auth";

/** Para onde vai quem entrou sem destino guardado (ou com um destino inseguro). */
const DEFAULT_DESTINATION = "/perfil";

/** Fecha o login na volta da Wix e leva a pessoa para onde ela ia. */
export function LoginReturn({ code, state, error, errorDescription }: LoginReturnParams) {
  const router = useRouter();
  const { refresh } = useMember();
  const [hasFailed, setHasFailed] = useState(false);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    // O código vale uma vez só, e o StrictMode roda o efeito duas vezes.
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    finishLoginAtWix({ code, state, error, errorDescription })
      .then(async (returnTo) => {
        await refresh();
        router.replace(getSafeRedirect(returnTo, window.location.origin, DEFAULT_DESTINATION));
      })
      .catch((failure: unknown) => {
        // Recarregar esta página (ou voltar a ela) depois de entrar não acha
        // mais o login pendente: quem já entrou segue em frente.
        if (isMember()) {
          router.replace(DEFAULT_DESTINATION);
          return;
        }
        console.error(failure);
        setHasFailed(true);
      });
  }, [code, state, error, errorDescription, refresh, router]);

  if (hasFailed) {
    return (
      <div>
        <h1 className="font-display text-2xl text-foreground">Não deu para entrar</h1>
        <p role="alert" className="mt-2 font-serif text-sm text-muted-foreground">
          A volta da Wix não completou a entrada. Tente entrar de novo.
        </p>
        <Link
          href="/login"
          className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 rounded-full px-7")}
        >
          Voltar ao login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl text-foreground">Entrando…</h1>
      <p role="status" className="mt-2 font-serif text-sm text-muted-foreground">
        Só um instante.
      </p>
    </div>
  );
}
