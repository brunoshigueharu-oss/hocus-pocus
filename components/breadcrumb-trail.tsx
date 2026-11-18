import Link from "next/link";

type BreadcrumbTrailProps = {
  /** Nome acessível da navegação. */
  label?: string;
  items: readonly { href: string; label: string }[];
  className?: string;
};

/** Trilha de navegação do topo das páginas de livro e de campanha. */
export function BreadcrumbTrail({
  label = "Trilha de navegação",
  items,
  className,
}: BreadcrumbTrailProps) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {items.map((item, index) => (
          <li key={item.href} className="flex items-center gap-2">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            <Link href={item.href} className="hover:text-foreground">
              {item.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
