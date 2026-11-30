import Link from "next/link";
import { Bell } from "lucide-react";

import { AddToCartButton } from "@/components/add-to-cart-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPurchaseLabel, isPurchasable } from "@/lib/data/book-availability";
import type { Book, BookStatus, Universe } from "@/lib/data/schemas";

import { UniverseShowcaseImage } from "./universe-showcase-image";

type UniverseSectionProps = {
  universe: Universe;
  book: Book;
};

/** Situação do título nesta edição, acima do botão. */
const STATUS_NOTE: Record<BookStatus, string> = {
  disponivel: "Disponível nesta edição",
  "pre-venda": "Em pré-venda",
  esgotado: "Esgotado nesta edição",
};

/**
 * Bloco de destaque do universo, na casca clara, equivalente ao
 * "UniverseSection" do Figma.
 *
 * Só renderiza quando o universo traz `showcase` (ilustração real + título
 * originais do material da editora) — ver `lib/data/universes.ts`. Sem essa
 * arte a seção some: o antigo placeholder
 * genérico ("Sobre o Universo X" com painel de `coverTone` e selo) foi
 * removido, porque em títulos como Robô de Madeira ele repetia a descrição do
 * universo sem acrescentar nada visualmente.
 */
export function UniverseSection({ universe, book }: UniverseSectionProps) {
  const { showcase } = universe;

  if (showcase) {
    return (
      <section className="relative overflow-hidden bg-background text-foreground border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-12 px-4 py-20 sm:px-6 lg:flex-row lg:py-28">
          <UniverseShowcaseImage
            src={showcase.image.src}
            alt={showcase.image.alt}
          />

          <div className="flex flex-col items-start gap-6 text-left">
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-2xl leading-tight text-foreground sm:text-3xl">
                {showcase.title}
              </h2>
              <div className="h-px w-full max-w-xl bg-border" />
            </div>

            <p className="max-w-xl whitespace-pre-line font-serif leading-relaxed text-foreground/70">
              {universe.description}
            </p>

            <div className="flex flex-col items-start gap-3">
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                {STATUS_NOTE[book.status]}
              </span>

              {!isPurchasable(book.status) ? (
                <Link
                  href="/contato"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 gap-2 rounded-full border-foreground/25 px-7 text-foreground hover:border-primary hover:bg-primary/5 hover:text-primary",
                  )}
                >
                  <Bell className="size-4" aria-hidden="true" />
                  Avise-me quando estiver disponível
                </Link>
              ) : (
                <AddToCartButton
                  type="book"
                  slug={book.slug}
                  label={getPurchaseLabel(book.status)}
                  addedLabel="Adicionado!"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
