"use client";

import Link from "next/link";
import { CircleUserRound, LogOut } from "lucide-react";

import { useMember } from "@/lib/wix/member-context";

import { MobileNav } from "./mobile-nav";
import { SignOutButton } from "./sign-out-button";

const ICON_LINK_CLASS =
  "hidden size-9 items-center justify-center rounded-full bg-foreground/5 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground md:inline-flex";

const MAX_INITIALS = 2;

function getInitials(displayName: string) {
  return displayName
    .split(" ")
    .slice(0, MAX_INITIALS)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/**
 * A parte do header que depende de quem está logado: ícones de conta/sair e
 * o menu mobile. Ilha cliente isolada para que `SiteHeader` continue sendo
 * Server Component.
 */
export function HeaderAccountLinks() {
  const { status } = useMember();
  const member = status.state === "member" ? status.member : null;

  return (
    <>
      {member ? (
        <>
          <Link
            href="/perfil"
            aria-label="Minha conta"
            className={`${ICON_LINK_CLASS} text-xs font-medium`}
          >
            {getInitials(member.profile?.nickname || member.loginEmail || "Conta")}
          </Link>
          <SignOutButton className={ICON_LINK_CLASS} aria-label="Sair">
            <LogOut className="size-[18px]" aria-hidden="true" />
          </SignOutButton>
        </>
      ) : (
        <Link href="/login" aria-label="Entrar" className={ICON_LINK_CLASS}>
          <CircleUserRound className="size-[18px]" aria-hidden="true" />
        </Link>
      )}
      <MobileNav isAuthenticated={member !== null} />
    </>
  );
}
