// components/require-auth.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useMember } from "@/lib/wix/member-context";

/**
 * Gate client-side pra rotas de membro (`/perfil`, `/carrinho`, `/checkout`).
 * Sem cookie de sessão pro servidor ver, não dá pra bloquear antes de
 * renderizar (ver spec, decisão 2) — o redirect acontece assim que o check
 * client-side resolve, com uma tela de carregando no meio.
 *
 * Só `anonymous` manda para o login. Se a checagem falhou (`error`), a pessoa
 * pode muito bem estar logada: a página oferece tentar de novo.
 */
export function RequireAuth({
  children,
  fallback = "/login",
}: {
  children: React.ReactNode;
  fallback?: string;
}) {
  const { status, refresh } = useMember();
  const isAnonymous = status.state === "anonymous";
  const router = useRouter();

  useEffect(() => {
    if (!isAnonymous) return;
    // Caminho E query string: `/checkout/confirmacao?orderId=…` precisa
    // voltar inteiro depois do login.
    const { pathname, search } = window.location;
    router.replace(`${fallback}?redirect=${encodeURIComponent(`${pathname}${search}`)}`);
  }, [isAnonymous, router, fallback]);

  if (status.state === "error") {
    return <MemberCheckFailed onRetry={refresh} />;
  }

  if (status.state !== "member") {
    return (
      <div className="p-12 text-center text-muted-foreground">Carregando…</div>
    );
  }

  return <>{children}</>;
}

function MemberCheckFailed({ onRetry }: { onRetry: () => Promise<void> }) {
  const [isRetrying, setIsRetrying] = useState(false);

  async function handleRetry() {
    setIsRetrying(true);
    await onRetry();
    setIsRetrying(false);
  }

  return (
    <div className="p-12 text-center">
      <p role="status" className="text-muted-foreground">
        Não conseguimos confirmar seu login agora.
      </p>
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={isRetrying}
        onClick={handleRetry}
        className="mt-6 h-11 rounded-full px-7"
      >
        {isRetrying ? "Tentando…" : "Tentar de novo"}
      </Button>
    </div>
  );
}
