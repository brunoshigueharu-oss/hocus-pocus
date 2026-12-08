import Image from "next/image";
import Link from "next/link";
import { Star, Truck } from "lucide-react";

import { CoverFrame } from "@/components/book-cover/cover-frame";
import { StillCoverVideo } from "@/components/book-cover/still-cover-video";
import { PurchaseAction } from "@/components/purchase-action";
import { resolveCartAvailability } from "@/lib/data/book-availability";
import type { Book, Combo } from "@/lib/data/schemas";
import { formatPrice } from "@/lib/format-price";

import { ComboOriginalPrice } from "./combo-original-price";
import { ComboVideoRotator } from "./combo-video-rotator";

type ComboBannerProps = {
  combo: Combo;
  /** Livros do kit, na ordem de `combo.bookSlugs`. */
  books: readonly Book[];
  /** Faixas dos livros do kit, na ordem de `combo.bookSlugs` e sem repetidas
   *  (ver `combos-section.tsx`). O palco roda entre elas; vazio quando
   *  nenhum livro do kit tem faixa. */
  videoSrcs: readonly string[];
};

/**
 * Banner em duas colunas: a faixa de vídeo com o nome do combo por cima à
 * esquerda e o painel branco da oferta (o que vem no kit, preço e CTA) à
 * direita — empilha no mobile, vídeo primeiro.
 */
export function ComboBanner({ combo, books, videoSrcs }: ComboBannerProps) {
  return (
    // Fundo da seção e painel da oferta são os dois brancos, então quem
    // recorta o banner é a `border-border` bege — o `ring-foreground/10` do
    // padrão de Card é escuro demais pra ficar rente ao vídeo e claro demais
    // pra segurar o painel, e some contra o branco da seção.
    <div className="grid overflow-hidden rounded-[28px] border border-border shadow-lg shadow-foreground/10 lg:grid-cols-[3fr_2fr]">
      <ComboStage combo={combo} videoSrcs={videoSrcs} />
      <ComboOffer combo={combo} books={books} />
    </div>
  );
}

/**
 * Painel da esquerda: as faixas de vídeo dos livros DO KIT em loop (mudas,
 * como as demais faixas do site — ver `video-banner.tsx`), uma de cada vez,
 * escurecidas por um degradê para o nome do combo em branco ficar legível em
 * qualquer frame.
 *
 * Sem nenhuma faixa no kit, cai na arte dedicada do combo (`combo.image`) e,
 * sem ela, no marrom sólido — o título branco funciona nos três casos. Quem
 * decide quanto tempo o banner fica em cena é o `CombosCarousel`: o rodízio
 * de faixas avisa quando acabou; sem faixa, vale o tempo de slide parado.
 */
function ComboStage({ combo, videoSrcs }: Omit<ComboBannerProps, "books">) {
  return (
    // No mobile a altura é só dessa faixa (o painel vem embaixo), e o título
    // de combo mais longo ocupa três linhas — daí o piso mais alto que o
    // `min-h-64` que bastaria para o vídeo sozinho.
    <div className="relative min-h-72 overflow-hidden bg-primary sm:min-h-80 lg:min-h-[26rem]">
      {videoSrcs.length > 0 ? (
        <ComboVideoRotator srcs={videoSrcs} />
      ) : combo.image ? (
        <Image
          src={combo.image.src}
          alt={combo.image.alt}
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 690px, 100vw"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-foreground/85 via-foreground/30 to-foreground/5"
      />

      <h3 className="absolute inset-x-0 bottom-0 p-6 font-display text-2xl leading-tight font-bold text-balance text-white sm:p-8 sm:text-3xl lg:text-4xl">
        {combo.title}
      </h3>
    </div>
  );
}

/**
 * Painel da direita: o que vem no kit (uma linha por livro, capa parada), o
 * preço e o CTA largo em amarelo da marca. Fundo branco igual ao da seção —
 * quem recorta o banner é a borda arredondada de `ComboBanner`.
 */
function ComboOffer({ combo, books }: Pick<ComboBannerProps, "combo" | "books">) {
  const originalPrice = combo.originalPrice ? formatPrice(combo.originalPrice.amount) : null;

  return (
    <div className="flex flex-col gap-6 bg-background p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <span className="text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
          {books.length} títulos no kit
        </span>
        <p className="font-serif text-sm leading-relaxed text-foreground/70">
          {combo.description}
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {books.map((book) => (
          <ComboBookRow key={book.slug} book={book} />
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-4 border-t border-border pt-5">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col">
            {originalPrice ? <ComboOriginalPrice amount={originalPrice} /> : null}
            <span className="flex items-center gap-2 font-display text-3xl font-bold text-foreground tabular-nums sm:text-4xl">
              {originalPrice ? <span className="sr-only">Por </span> : null}
              {formatPrice(combo.price.amount)}
              {originalPrice ? (
                <Star
                  aria-hidden="true"
                  className="size-6 animate-combo-star fill-brand-yellow text-brand-yellow sm:size-7"
                />
              ) : null}
            </span>
          </div>

          {combo.freeShipping ? (
            <span className="flex items-center gap-1.5 pb-1 text-xs font-bold tracking-[0.08em] text-primary uppercase">
              <Truck aria-hidden="true" className="size-4" />
              Frete grátis
            </span>
          ) : null}
        </div>

        <PurchaseAction
          type="combo"
          slug={combo.slug}
          label={combo.ctaLabel}
          availability={resolveCartAvailability(combo.wixProductId)}
          isFullWidth
        />
      </div>
    </div>
  );
}

/** Uma linha do kit: capa pequena + título e autor, a linha inteira levando
 *  à página do livro. O link sai do título e se estica sobre a linha com
 *  `after:inset-0` (mesmo padrão de `components/book-card.tsx`): o card todo
 *  fica clicável, mas com uma única parada de tabulação, e o leitor de tela
 *  anuncia o link pelo título, não pela descrição da capa.
 *
 *  A capa continua parada no frame frontal (`StillCoverVideo`) — aqui ela é
 *  referência visual do item da lista, não o objeto em destaque —, mas o
 *  `group` liga o zoom de hover/foco do `CoverFrame`, que é o sinal de que dá
 *  pra clicar. */
function ComboBookRow({ book }: { book: Book }) {
  return (
    <li className="group relative flex items-center gap-3">
      <CoverFrame
        title={book.title}
        alt={book.coverAlt}
        video={book.coverVideo}
        className="w-12 shrink-0 sm:w-14"
      >
        {(video) => <StillCoverVideo video={video} />}
      </CoverFrame>
      <div className="min-w-0">
        <p className="font-display text-sm leading-snug font-semibold text-foreground">
          <Link
            href={`/catalogo/${book.slug}`}
            className="rounded underline-offset-4 outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-primary group-hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {book.title}
          </Link>
        </p>
        <p className="text-xs text-muted-foreground">{book.author.name}</p>
      </div>
    </li>
  );
}
