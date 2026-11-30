import Link from "next/link";

import { NAV_LINKS } from "@/lib/nav-links";

import { CartLink } from "./cart-link";
import { HeaderAccountLinks } from "./header-account-links";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";
import { Seal } from "./seal";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 justify-self-start">
          <Seal className="size-9" />
          <Wordmark className="h-7 w-auto text-foreground" />
        </Link>

        {/* `md` e não `sm`: com cinco itens a navegação estoura entre 640px e 768px. */}
        {/* Grid de 3 colunas com as pontas em `1fr`: como elas dividem o
            espaço sobrante igualmente, a coluna central (auto) fica
            centralizada de verdade, mesmo o bloco de ícones sendo mais largo
            que o logo (com `auto_1fr_auto` ou flex justify-between o centro
            do nav fica deslocado pela diferença de largura entre as pontas). */}
        <nav aria-label="Navegação principal" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              className="text-xs font-medium uppercase tracking-[0.2em] text-foreground/70 transition-colors hover:text-primary"
              activeClassName="text-primary"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-1 justify-self-end">
          <CartLink className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/5 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none md:size-9" />

          <HeaderAccountLinks />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
