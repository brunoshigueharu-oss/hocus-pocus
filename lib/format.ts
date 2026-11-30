import "server-only";

/**
 * Formatação de datas.
 *
 * `server-only` é intencional: a resolução de locale de data pode divergir
 * entre servidor e navegador — usar isto num Client Component causaria erro
 * de hidratação. Formate no servidor e passe a string pronta.
 */

const longDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/** Data ISO ("2025-10-14") como meia-noite local — o `T00:00` evita o
 * deslocamento de fuso que `new Date("2025-10-14")` (UTC) causaria. */
function parseIsoDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

export function formatDate(isoDate: string): string {
  return longDateFormatter.format(parseIsoDate(isoDate));
}

export function formatDateRange(startsAt: string, endsAt: string | null): string {
  const start = shortDateFormatter.format(parseIsoDate(startsAt));
  if (!endsAt) {
    return `A partir de ${start}`;
  }
  return `${start} a ${shortDateFormatter.format(parseIsoDate(endsAt))}`;
}
