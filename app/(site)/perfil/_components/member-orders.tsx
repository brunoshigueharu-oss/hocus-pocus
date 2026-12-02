"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { OrderCard } from "./order-card";
import { useMemberOrders } from "./use-member-orders";

const PILL_CLASSNAME = "mt-6 h-11 rounded-full px-7";

/** Login que volta para a conta. */
const SIGN_IN_AGAIN_HREF = "/login?redirect=%2Fperfil";

/** Lista de pedidos da conta, com os estados de carregando, vazio, falha,
 * sessão encerrada e lista indisponível. */
export function MemberOrders() {
  const { ordersState, retry } = useMemberOrders();

  if (ordersState.state === "loading") {
    return (
      <p role="status" className="mt-6 text-muted-foreground">
        Carregando seus pedidos…
      </p>
    );
  }

  if (ordersState.state === "signed-out") {
    return (
      <Notice>
        <p role="status" className="font-serif text-muted-foreground">
          Sua sessão expirou. Entre de novo para ver seus pedidos.
        </p>
        <Link href={SIGN_IN_AGAIN_HREF} className={cn(buttonVariants({ variant: "outline", size: "lg" }), PILL_CLASSNAME)}>
          Entrar
        </Link>
      </Notice>
    );
  }

  if (ordersState.state === "unavailable") {
    return (
      <Notice>
        <p role="status" className="font-serif text-muted-foreground">
          A lista de pedidos ainda não está disponível por aqui. A confirmação
          de cada compra chega no seu e-mail.
        </p>
      </Notice>
    );
  }

  if (ordersState.state === "error") {
    return (
      <Notice>
        <p role="status" className="font-serif text-muted-foreground">
          Não conseguimos carregar seus pedidos agora.
        </p>
        <Button type="button" variant="outline" size="lg" onClick={retry} className={PILL_CLASSNAME}>
          Tentar de novo
        </Button>
      </Notice>
    );
  }

  if (ordersState.orders.length === 0) {
    return (
      <Notice>
        <p className="font-display text-lg text-foreground">Você ainda não fez pedidos com esta conta</p>
        <p className="mt-2 font-serif text-muted-foreground">
          Quando você comprar um livro, o pedido aparece aqui.
        </p>
        <Link href="/catalogo" className={cn(buttonVariants({ variant: "brand", size: "lg" }), PILL_CLASSNAME)}>
          Ver catálogo
        </Link>
      </Notice>
    );
  }

  return (
    <ul className="mt-6 flex flex-col gap-4">
      {ordersState.orders.map((order) => (
        <li key={order.id}>
          <OrderCard order={order} />
        </li>
      ))}
    </ul>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-xl border border-dashed border-border px-5 py-10 text-center">
      {children}
    </div>
  );
}
