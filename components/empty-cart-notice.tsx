import type { ReactNode } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Estado vazio do carrinho, igual em `/carrinho` e `/checkout`. `children`
 * entra entre o texto e o botão (o aviso de "desfazer" do carrinho). */
export function EmptyCartNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-2xl text-foreground">Seu carrinho está vazio</h1>
      <p className="mt-3 font-serif text-muted-foreground">
        Ainda não há nada por aqui. Que tal dar uma volta pelo catálogo?
      </p>
      {children}
      <Link
        href="/catalogo"
        className={cn(buttonVariants({ variant: "brand", size: "lg" }), "mt-8 h-11 rounded-full px-7")}
      >
        Ver catálogo
      </Link>
    </div>
  );
}
