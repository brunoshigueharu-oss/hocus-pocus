import type { Locale, Universe } from "@/lib/data/schemas";
import { LazyVideo } from "@/components/lazy-video";

type CollectionsGuideSectionProps = {
  universe: Universe;
  locale: Locale;
};

/**
 * Seção institucional estática ("Entenda as Coleções do Planta" no Figma).
 *
 * O texto é do universo (`collectionsGuide`, em `lib/data/universes.ts`) —
 * hoje só o de Planta tem, explicando as coleções Graphic Novel e Contos do
 * Planta. Nos demais a seção some (retorna `null`).
 */
export function CollectionsGuideSection({
  universe,
  locale,
}: CollectionsGuideSectionProps) {
  const guide = universe.collectionsGuide;
  if (!guide) {
    return null;
  }

  const labels = guide[locale] ?? guide.pt;

  return (
    <section className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-16 px-4 py-20 sm:px-6 lg:flex-row">
        <div className="flex flex-1 flex-col gap-6">
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">
            {labels.heading}
          </h2>
          {labels.paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="max-w-lg font-serif leading-relaxed text-muted-foreground"
            >
              {paragraph}
            </p>
          ))}
          <div className="flex flex-col gap-2">
            <p className="max-w-lg font-serif font-semibold leading-relaxed text-foreground">
              {labels.whereToStart}
            </p>
            <p className="max-w-lg font-serif leading-relaxed text-muted-foreground">
              {labels.whereToStartBody}
            </p>
          </div>
        </div>

        {/* Sem cor de fundo de propósito: o vídeo é branco puro em todas as
            bordas, igual ao fundo da página. Um `bg-*` aqui não fica escondido
            atrás do vídeo — ele vaza nos arcos antialiasados dos cantos
            arredondados, e no Safari (que compõe a camada de vídeo à parte e
            clipa o raio de forma mais grosseira) vira uma borda visível
            contornando o vídeo. */}
        <div
          aria-hidden="true"
          className="relative aspect-[3/4] w-full max-w-sm shrink-0 overflow-hidden rounded-2xl lg:w-[420px]"
        >
          <LazyVideo
            className="h-full w-full object-cover"
            src={guide.videoSrc}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      </div>
    </section>
  );
}
