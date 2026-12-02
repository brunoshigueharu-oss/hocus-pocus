"use client";

import Link from "next/link";
import { CircleUserRound, LogOut } from "lucide-react";

import { getAccountHref } from "@/lib/nav-links";
import { useMember } from "@/lib/wix/member-context";

import { SignOutButton } from "./sign-out-button";

const ICON_LINK_CLASS =
  "hidden size-9 items-center justify-center rounded-full bg-foreground/5 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground md:inline-flex";

const MAX_INITIALS = 2;

/** Iniciais das primeiras palavras. Espaço sobrando no começo ou entre os
 * nomes não conta como palavra. */
function getInitials(displayName: string) {
  return displayName
    .trim()
    .split(/\s+/)
    .slice(0, MAX_INITIALS)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

/**
 * Ícones de conta/sair do header (desktop) — a parte que depende de quem está
 * logado. Ilha cliente isolada para que `SiteHeader` continue sendo Server
 * Component; o menu mobile lê o mesmo `useMember` por conta própria.
 */
export function HeaderAccountLinks() {
  const { status } = useMember();
  const member = status.state === "member" ? status.member : null;
  const accountHref = getAccountHref(member !== null);

  if (!member) {
    return (
      <Link href={accountHref} aria-label="Entrar" className={ICON_LINK_CLASS}>
        <CircleUserRound className="size-[18px]" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <>
      <Link
        href={accountHref}
        aria-label="Minha conta"
        className={`${ICON_LINK_CLASS} text-xs font-medium`}
      >
        {getInitials(member.profile?.nickname?.trim() || member.loginEmail || "Conta")}
      </Link>
      <SignOutButton className={ICON_LINK_CLASS} aria-label="Sair">
        <LogOut className="size-[18px]" aria-hidden="true" />
      </SignOutButton>
    </>
  );
}
