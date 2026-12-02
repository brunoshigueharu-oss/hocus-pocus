import type { Metadata } from "next";

import { firstSearchParam } from "@/lib/search-params";

import { ConfirmationContent } from "./_components/confirmation-content";

export const metadata: Metadata = {
  title: "Confirmação do pedido",
  description: "Confirmação do seu pedido na Hocus Pocus.",
};

export default async function CheckoutConfirmationPage({
  searchParams,
}: PageProps<"/checkout/confirmacao">) {
  const { orderId } = await searchParams;
  return <ConfirmationContent orderId={firstSearchParam(orderId)} />;
}
