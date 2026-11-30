import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

/**
 * "Sobre o Autor" — o mesmo bloco na página de livro e na de campanha. Obra
 * em dupla (`author.people`) vira "Sobre os Autores", com uma bio para cada
 * pessoa sob o nome dela; sem bio nenhuma, fica só a linha de crédito.
 *
 * `isWide`: o bloco ocupa a largura da página (campanha) em vez de uma coluna
 * dela (livro), e as bios da dupla cabem lado a lado.
 */
export function AboutAuthor({
  author,
  isWide = false,
}: {
  author: Book["author"];
  isWide?: boolean;
}) {
  const { name, bio, people } = author;

  return (
    <div>
      <h2 className="font-display text-2xl text-foreground sm:text-3xl">
        {people ? "Sobre os Autores" : "Sobre o Autor"}
      </h2>

      {people ? (
        <div className={cn("mt-6 grid gap-10", isWide && "lg:grid-cols-2 lg:gap-16")}>
          {people.map((person) => (
            <div key={person.name}>
              <h3 className="font-display text-lg text-foreground">{person.name}</h3>
              <AuthorBio text={person.bio} className="mt-3" />
            </div>
          ))}
        </div>
      ) : bio ? (
        <AuthorBio text={bio} className="mt-6" />
      ) : (
        <p className="mt-6 font-serif text-muted-foreground">{name}</p>
      )}
    </div>
  );
}

/** `whitespace-pre-line`: parte das bios vem em mais de um parágrafo,
 * separados por quebra dupla em `lib/data/books`. */
function AuthorBio({ text, className }: { text: string; className: string }) {
  return (
    <p className={cn("whitespace-pre-line font-serif leading-relaxed text-muted-foreground", className)}>
      {text}
    </p>
  );
}
