import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ABOUT } from "@/lib/data/about";
import { cn } from "@/lib/utils";

import { ArtworkStack } from "./_components/artwork-stack";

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
      <PageHeader eyebrow="Sobre" title={ABOUT.title} intro={ABOUT.subtitle} />

      {/* Mesmas colunas dos parceiros abaixo: a pilha alinha com a foto. */}
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[7fr_5fr] lg:gap-6">
        <p className="font-serif text-xl leading-relaxed text-foreground/85 lg:max-w-[26rem] lg:text-2xl lg:leading-relaxed">
          {ABOUT.lead}
        </p>

        <ArtworkStack artworks={ABOUT.artworks} />
      </section>

      <section className="border-t border-border">
        <ul className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 sm:py-20">
          {ABOUT.partners.map((partner) => (
            // As colunas trocam de lado a cada linha: texto largo e foto
            // estreita, depois o inverso. No celular o texto vem sempre antes.
            <li
              key={partner.name}
              className="group grid gap-6 lg:grid-cols-[7fr_5fr]"
            >
              <div className="rounded-xl border border-border p-6 sm:p-10 lg:group-even:order-last">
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
              </div>
              <div className="relative min-h-80 overflow-hidden rounded-xl border border-border">
                <Image
                  src={partner.photo.src}
                  alt={partner.photo.alt}
                  fill
                  sizes="(min-width: 1152px) 640px, (min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                />
              </div>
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
