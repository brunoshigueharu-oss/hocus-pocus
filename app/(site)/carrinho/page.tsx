import type { Metadata } from "next";

import { CarrinhoContent } from "./_components/content";

export const metadata: Metadata = {
  title: "Carrinho",
  description: "Revise os itens do seu carrinho antes de finalizar o pedido.",
};

export default function CarrinhoPage() {
  return <CarrinhoContent />;
}
