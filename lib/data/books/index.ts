import { bookSchema, type Book } from "../schemas";
import { UNIVERSES, UNIVERSE_SLUGS } from "../universes";
import { mrPlantABipedAmongPlants } from "./mr-plant-a-biped-among-plants";
import { necroplanta } from "./necroplanta";
import { osContosDoPlanta1 } from "./os-contos-do-planta-1";
import { osContosDoPlanta2 } from "./os-contos-do-planta-2";
import { osContosDoPlantaCaixaDeReliquias } from "./os-contos-do-planta-caixa-de-reliquias";
import { roboDeMadeiraAtlasCianus } from "./robo-de-madeira-atlas-cianus";
import { roboDeMadeiraAtlasCianusArtEdition } from "./robo-de-madeira-atlas-cianus-art-edition";
import { umBipedeEntrePlantas } from "./um-bipede-entre-plantas";
import { yanayag } from "./yanayag";
import { yanayagNoite } from "./yanayag-noite";

/**
 * Catálogo real da Hocus Pocus (fonte: PDF da editora).
 *
 * Preço, autor, título e (na maioria) o vídeo de capa já vieram; sinopse,
 * ficha técnica (ISBN, dimensões etc.) e link de compra ainda não — ver
 * campos opcionais em ../schemas.ts. Completar assim que a editora enviar.
 *
 * PLACEHOLDER: em todo título além de `um-bipede-entre-plantas`,
 * `mr-plant-a-biped-among-plants`, `os-contos-do-planta-1`,
 * `os-contos-do-planta-2`, `robo-de-madeira-atlas-cianus`,
 * `robo-de-madeira-atlas-cianus-art-edition`,
 * `os-contos-do-planta-caixa-de-reliquias` e `necroplanta`
 * (esses oito já com a ficha real da editora), os
 * campos `synopsis`, `excerpt`, `specs` e `upsell` abaixo são texto de
 * preenchimento (ISBN incluso) só para exercitar o template da página de
 * livro com todas as seções visíveis — substituir pelo conteúdo real assim
 * que a editora enviar a ficha de cada título. `parallax` e `videoBannerSrc`
 * ficam de fora por dependerem de arte que ainda não existe para esses livros.
 *
 * Um arquivo por título, nesta pasta; a ordem do array abaixo é a ordem de
 * exibição no catálogo.
 */
const RAW_BOOKS = [
  mrPlantABipedAmongPlants,
  osContosDoPlanta1,
  osContosDoPlanta2,
  roboDeMadeiraAtlasCianus,
  roboDeMadeiraAtlasCianusArtEdition,
  osContosDoPlantaCaixaDeReliquias,
  necroplanta,
  yanayag,
  yanayagNoite,
  umBipedeEntrePlantas,
];

export const BOOKS: readonly Book[] = bookSchema
  .array()
  // Integridade referencial: um universeSlug inexistente explode aqui, no boot,
  // em vez de virar um link morto em produção.
  .refine(
    (books) => books.every((book) => UNIVERSE_SLUGS.has(book.universeSlug)),
    { message: "Livro aponta para um universo que não existe em universes.ts" },
  )
  // Todo slug de livro citado por um livro ou por um universo precisa existir:
  // um `compareEdition.baseBookSlug`, `editionOf` ou capa de `family` solto
  // não quebra nada sozinho — só faz a seção sumir ou o link morrer em
  // silêncio — melhor quebrar o build.
  .refine(
    (books) => {
      const slugs = new Set(books.map((book) => book.slug));
      const referenced = [
        ...books.flatMap((book) => [book.compareEdition?.baseBookSlug, book.editionOf]),
        ...UNIVERSES.flatMap((universe) => universe.family?.covers.map((cover) => cover.bookSlug)),
      ];
      return referenced.every((slug) => slug === undefined || slugs.has(slug));
    },
    { message: "compareEdition.baseBookSlug, editionOf ou capa de universe.family aponta para um livro que não existe" },
  )
  // Slug duplicado sobrescreveria silenciosamente uma entrada em BOOKS_BY_SLUG.
  .refine((books) => new Set(books.map((book) => book.slug)).size === books.length, {
    message: "Slug de livro duplicado em lib/data/books",
  })
  .parse(RAW_BOOKS);

/** `BOOKS` filtrado para `published !== false` — o que a vitrine pública usa. */
export const PUBLISHED_BOOKS: readonly Book[] = BOOKS.filter((book) => book.published);

/** `PUBLISHED_BOOKS` filtrado para `catalogVisible !== false` — a vitrine
 * geral do catálogo (grid e "outros livros do universo"). Título com página
 * própria no ar mas fora daqui só aparece dentro de uma campanha. */
export const CATALOG_VISIBLE_BOOKS: readonly Book[] = PUBLISHED_BOOKS.filter(
  (book) => book.catalogVisible,
);

export const BOOKS_BY_SLUG: ReadonlyMap<string, Book> = new Map(
  BOOKS.map((book) => [book.slug, book]),
);

export const BOOKS_BY_UNIVERSE: ReadonlyMap<string, readonly Book[]> = new Map(
  BOOKS.reduce((groups, book) => {
    const current = groups.get(book.universeSlug) ?? [];
    current.push(book);
    groups.set(book.universeSlug, current);
    return groups;
  }, new Map<string, Book[]>()),
);
