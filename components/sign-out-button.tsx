"use client";

import { useRouter } from "next/navigation";

import { useMember } from "@/lib/wix/member-context";

export function SignOutButton({
  className,
  children,
  "aria-label": ariaLabel,
}: {
  className?: string;
  children: React.ReactNode;
  "aria-label"?: string;
}) {
  const { logout } = useMember();
  const router = useRouter();

  async function handleSignOut() {
    try {
      await logout();
    } catch {
      // A Wix não devolveu a página de logout, mas `logout()` já pôs o status
      // em anônimo e limpou a sessão local — não sobra estado inconsistente
      // pro router herdar, então uma navegação client-side normal já basta.
      router.push("/");
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={className}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}
