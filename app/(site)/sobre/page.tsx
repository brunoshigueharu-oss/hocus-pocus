import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Seal } from "@/components/seal";
import { buttonVariants } from "@/components/ui/button";
import { ABOUT } from "@/lib/data/about";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sobre",
  description: ABOUT.description,
};

/**
 * Quem faz a editora: o texto da Hocus Pocus com o selo da marca e os dois
 * parceiros por trás dela, lado a lado, cada um com o logo (ver
 * `lib/data/about.ts`).
 *
 * "Como trabalhamos" e "Os universos" saíram em 2026-11: eram texto provisório
 * (princípios e universos inventados) e contradiziam o da editora.
 */
export default function SobrePage() {
  return (
    <>
      <PageHeader eyebrow="Sobre" title={ABOUT.title} intro={ABOUT.subtitle} />

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[7fr_5fr] lg:gap-6">
        <p className="font-serif text-xl leading-relaxed text-foreground/85 lg:max-w-[26rem] lg:text-2xl lg:leading-relaxed">
          {ABOUT.lead}
        </p>

        {/* O selo da marca no lugar das ilustrações dos livros (pedido do
            usuário, 2026-12-08). */}
        <div className="flex justify-center">
          <Seal className="h-56 w-auto sm:h-72" />
        </div>
      </section>

      <section className="border-t border-border">
        {/* Os dois parceiros lado a lado no desktop. A grade estica as duas
            caixas até a altura da maior, então ficam sempre iguais. */}
        <ul className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
          {ABOUT.partners.map((partner) => (
            <li
              key={partner.name}
              className="rounded-xl border border-border p-6 sm:p-10"
            >
              {/* A mesma altura para os dois logos: um é um símbolo quadrado,
                  o outro um lockup horizontal, e é a altura que os alinha. */}
              <Image
                src={partner.logo.src}
                alt={`Logo do ${partner.name}`}
                width={partner.logo.width}
                height={partner.logo.height}
                sizes="288px"
                className="h-24 w-auto max-w-full object-contain object-left"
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

      <section className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 sm:py-20 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div>
            <h2 className="font-display text-2xl text-foreground sm:text-3xl">
              Quer publicar conosco?
            </h2>
            <p className="mt-3 max-w-xl font-serif leading-relaxed text-foreground/70">
              Lemos tudo o que chega, mas respondemos devagar, pelo mesmo motivo
              que publicamos devagar.
            </p>
          </div>
          <Link
            href="/contato"
            className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-7")}
          >
            Falar com a editora
          </Link>
        </div>
      </section>
    </>
  );
}
