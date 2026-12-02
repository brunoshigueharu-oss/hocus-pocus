"use client";

import { LogOut } from "lucide-react";

import { SignOutButton } from "@/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMember } from "@/lib/wix/member-context";
import type { WixMember } from "@/lib/wix/members-auth";

import { MemberOrders } from "./member-orders";

/** Nome de quem está logado: o que a pessoa escreveu em "Nome" no cadastro
 * (a Wix guarda como apelido), senão o nome do contato. */
function getMemberName(member: WixMember): string | null {
  const nickname = member.profile?.nickname?.trim();
  if (nickname) return nickname;
  const fullName = [member.contact?.firstName, member.contact?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || null;
}

/**
 * "Minha conta": quem está logado, os pedidos e a saída. Client Component
 * porque a sessão do membro só existe no navegador; o layout da rota
 * (`RequireAuth`) só a renderiza para um membro.
 */
export function AccountContent() {
  const { status } = useMember();
  if (status.state !== "member") return null;

  const { member } = status;
  const name = getMemberName(member);
  const email = member.loginEmail ?? null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl text-foreground sm:text-3xl">Minha conta</h1>

      <section
        aria-label="Seus dados"
        className="mt-8 flex flex-col gap-5 rounded-xl border border-border bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <p className="font-display text-lg text-foreground">{name ?? email ?? "Sua conta"}</p>
          {name && email ? <p className="mt-0.5 break-all text-sm text-muted-foreground">{email}</p> : null}
        </div>
        <SignOutButton
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 shrink-0 rounded-full px-7")}
        >
          <LogOut aria-hidden="true" />
          Sair
        </SignOutButton>
      </section>

      <section aria-labelledby="orders-heading" className="mt-12">
        <h2 id="orders-heading" className="font-display text-xl text-foreground sm:text-2xl">
          Seus pedidos
        </h2>
        <MemberOrders />
      </section>
    </div>
  );
}
