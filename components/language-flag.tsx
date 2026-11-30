import Image from "next/image";

import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

type FlagCode = NonNullable<Book["languageFlag"]>;

type LanguageFlagProps = {
  flag: FlagCode;
  className?: string;
};

const FLAGS: Record<FlagCode, { src: string; label: string }> = {
  us: { src: "/images/bandeiras/us.svg", label: "Edição em inglês" },
};

/**
 * Bandeira que acompanha o título de uma edição impressa em outro idioma —
 * na página do livro, no card do catálogo e no card de upsell. O rótulo é em
 * português, como o resto do site: a bandeira diz o idioma do livro, não o
 * da página.
 *
 * Vai inline no fim do título e é dimensionada em `em`, então acompanha o
 * tamanho do heading onde estiver. Títulos menores (cards) podem subir a
 * proporção via `className` (ex. `h-[0.6em]`) para a bandeira não sumir.
 */
export function LanguageFlag({ flag, className }: LanguageFlagProps) {
  const { src, label } = FLAGS[flag];

  return (
    <Image
      src={src}
      alt={label}
      title={label}
      width={38}
      height={20}
      className={cn(
        "ml-[0.3em] inline-block h-[0.5em] w-auto rounded-[2px] align-[0.12em] ring-1 ring-foreground/10",
        className,
      )}
    />
  );
}
