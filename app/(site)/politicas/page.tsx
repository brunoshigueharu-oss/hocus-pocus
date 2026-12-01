import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { ARE_POLICIES_APPROVED, POLICIES } from "@/lib/data/policies";
import { PolicyText } from "./_components/policy-text";

export const metadata: Metadata = {
  title: "Políticas da loja",
  description:
    "Entrega, pré-venda, trocas e devoluções, pagamento e privacidade na Hocus Pocus.",
  robots: ARE_POLICIES_APPROVED ? undefined : { index: false },
};

export default function PoliticasPage() {
  // Rascunho não vai ao ar: em produção a rota só existe depois de aprovada.
  if (!ARE_POLICIES_APPROVED && process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <>
      <PageHeader
        eyebrow="Políticas"
        title="Como vendemos, entregamos e trocamos."
        intro="O que vale para toda compra feita aqui."
      />

      {ARE_POLICIES_APPROVED ? null : (
        <p className="bg-brand-yellow px-4 py-3 text-center text-sm font-medium text-foreground">
          Rascunho para aprovação da editora. Esta página ainda não está no ar.
        </p>
      )}

      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[14rem_1fr]">
        <nav
          aria-label="Seções das políticas"
          className="flex flex-col gap-3 text-sm lg:sticky lg:top-28 lg:self-start"
        >
          {POLICIES.map((policy) => (
            <a
              key={policy.id}
              href={`#${policy.id}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {policy.title}
            </a>
          ))}
        </nav>

        <div className="flex max-w-3xl flex-col gap-16">
          {POLICIES.map((policy) => (
            <section key={policy.id} id={policy.id} className="scroll-mt-28">
              <h2 className="font-display text-2xl text-foreground sm:text-3xl">{policy.title}</h2>
              <div className="mt-6 flex flex-col gap-4 font-serif leading-relaxed text-foreground/70">
                {policy.body.map((paragraph) => (
                  <p key={paragraph}>
                    <PolicyText text={paragraph} />
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
