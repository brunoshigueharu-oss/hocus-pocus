import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Seal } from "@/components/seal";
import { ABOUT } from "@/lib/data/about";

export const metadata: Metadata = {
  title: "Sobre",
  description: ABOUT.description,
};

/**
 * Quem faz a editora: o texto da Hocus Pocus e os dois parceiros por trás dela,
 * cada um com o logo (ver `lib/data/about.ts`).
 *
 * "Como trabalhamos" e "Os universos" saíram em 2026-11: eram texto provisório
 * (princípios e universos inventados) e contradiziam o da editora.
 */
export default function SobrePage() {
  return (
    <>
      <PageHeader eyebrow="Sobre" title={ABOUT.title} />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="max-w-3xl font-serif text-xl leading-relaxed text-foreground/85 sm:text-2xl">
          {ABOUT.lead}
        </p>

        <ul className="mt-16 grid gap-16 border-t border-border pt-16 lg:grid-cols-2">
          {ABOUT.partners.map((partner) => (
            <li key={partner.name}>
              {/* A mesma altura para os dois logos: um é um símbolo quadrado, o
                  outro um lockup horizontal, e é a altura que os alinha. */}
              <Image
                src={partner.logo.src}
                alt={`Logo do ${partner.name}`}
                width={partner.logo.width}
                height={partner.logo.height}
                sizes="288px"
                className="h-24 w-auto"
              />
              <h2 className="mt-8 font-display text-2xl text-foreground sm:text-3xl">
                {partner.name}
              </h2>
              {partner.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-6 font-serif leading-relaxed text-foreground/70"
                >
                  {paragraph}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section className="relative overflow-hidden border-t border-border">
        <Seal
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 opacity-[0.04]"
        />
        <div className="relative mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
          <h2 className="font-display text-3xl text-foreground sm:text-4xl">
            Quer publicar conosco?
          </h2>
          <p className="mt-4 font-serif text-lg text-muted-foreground">
            Lemos tudo o que chega, mas respondemos devagar, pelo mesmo motivo
            que publicamos devagar.
          </p>
          <Link
            href="/contato"
            className="mt-8 inline-flex text-xs font-medium uppercase tracking-[0.2em] text-primary underline-offset-4 hover:underline"
          >
            Falar com a editora →
          </Link>
        </div>
      </section>
    </>
  );
}
