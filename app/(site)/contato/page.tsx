import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { CONTACT_CHANNELS } from "@/lib/data/contact";
import { ContactChannels, ContactTopics } from "./_components/contact-aside";
import { ContactForm } from "./_components/contact-form";
import { contactDelivery } from "./_lib/contact-delivery";

export const metadata: Metadata = {
  title: "Contato",
  description:
    "Fale com a Hocus Pocus: envio de originais, pedidos, imprensa e demais assuntos.",
};

export default function ContatoPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contato"
        title="Fale com a editora."
        intro="Lemos tudo o que chega. Respondemos devagar, pelo mesmo motivo que publicamos devagar."
      />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-16 lg:grid-cols-[1fr_1.2fr]">
          {contactDelivery ? <ContactTopics /> : <ContactChannels />}

          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <h2 className="font-display text-2xl text-foreground">
              Enviar uma mensagem
            </h2>
            {contactDelivery ? (
              <>
                <p className="mt-2 font-serif text-sm text-muted-foreground">
                  Todos os campos são obrigatórios.
                </p>
                <div className="mt-8">
                  <ContactForm />
                </div>
              </>
            ) : (
              <p className="mt-2 font-serif text-sm text-muted-foreground">
                {CONTACT_CHANNELS.length > 0
                  ? "O formulário está temporariamente fora do ar. Escreva direto para um dos canais ao lado; é por lá que respondemos."
                  : "O formulário também abre em breve."}
              </p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
