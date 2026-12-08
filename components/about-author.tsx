import { ReadMore } from "@/components/read-more";
import type { Book } from "@/lib/data/schemas";
import { cn } from "@/lib/utils";

/**
 * "Sobre o Autor" — o mesmo bloco na página de livro e na de campanha. Obra
 * em dupla (`author.people`) vira "Sobre os Autores", com uma bio para cada
 * pessoa sob o nome dela; sem bio nenhuma, fica só a linha de crédito.
 *
 * `isCollapsed`: da bio de cada pessoa da dupla aparece só o primeiro parágrafo,
 * com o resto atrás do "Leia mais". É o caso da campanha, que já é longa e onde
 * elas são apoio, não o assunto.
 */
export function AboutAuthor({
  author,
  isCollapsed = false,
}: {
  author: Book["author"];
  isCollapsed?: boolean;
}) {
  const { name, bio, people } = author;

  return (
    <div>
      <h2 className="font-display text-2xl text-foreground sm:text-3xl">
        {people ? "Sobre os Autores" : "Sobre o Autor"}
      </h2>

      {people ? (
        <div className={cn("mt-6 grid", isCollapsed ? "gap-7" : "gap-10")}>
          {people.map((person) => (
            <div key={person.name}>
              <h3 className="font-display text-lg text-foreground">{person.name}</h3>
              {isCollapsed ? (
                <CollapsedBio name={person.name} text={person.bio} />
              ) : (
                <AuthorBio text={person.bio} className="mt-3" />
              )}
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

const PARAGRAPH_BREAK = "\n\n";

function CollapsedBio({ name, text }: { name: string; text: string }) {
  const [lead, ...rest] = text.split(PARAGRAPH_BREAK);

  return (
    <>
      <AuthorBio text={lead} className="mt-3" />
      {rest.length > 0 ? (
        <ReadMore label={name}>
          <AuthorBio text={rest.join(PARAGRAPH_BREAK)} className="pt-6" />
        </ReadMore>
      ) : null}
    </>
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
