const MS_PER_DAY = 86_400_000;

export type Countdown =
  | { phase: "upcoming"; days: number }
  | { phase: "running"; days: number }
  | { phase: "ended" };

/** Data local de hoje como "AAAA-MM-DD" — o mesmo formato das datas do schema. */
export function toLocalIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Dias de calendário entre duas datas "AAAA-MM-DD". Conta em UTC para o
 * horário de verão não roubar nem somar uma hora no meio da conta. */
function calendarDaysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / MS_PER_DAY);
}

/**
 * Em que pé está o prazo da campanha num dado dia. Antes de abrir: quantos
 * dias faltam para começar. Aberta: quantos dias restam contando o de hoje —
 * a campanha que fecha hoje ainda tem "1 dia restante". Depois do último
 * dia: encerrada.
 */
export function getCountdown(todayIso: string, startsAt: string, endsAt: string): Countdown {
  if (todayIso < startsAt) {
    return { phase: "upcoming", days: calendarDaysBetween(todayIso, startsAt) };
  }

  const daysLeft = calendarDaysBetween(todayIso, endsAt) + 1;
  return daysLeft > 0 ? { phase: "running", days: daysLeft } : { phase: "ended" };
}
