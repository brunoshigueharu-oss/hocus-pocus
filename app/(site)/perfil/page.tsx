import type { Metadata } from "next";

import { AccountContent } from "./_components/account-content";

export const metadata: Metadata = {
  title: "Minha conta",
  description: "Seus dados e seus pedidos na Hocus Pocus.",
  robots: { index: false, follow: false },
};

export default function PerfilPage() {
  return <AccountContent />;
}
