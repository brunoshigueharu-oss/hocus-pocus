"use client";

import { useSyncExternalStore } from "react";

import { getCountdown, toLocalIsoDate } from "../_lib/countdown";

/**
 * "18 DIAS RESTANTES" (node 211:1422 do Figma), com duas variações: antes de
 * abrir vira "COMEÇA EM N DIAS", depois do prazo vira "PRAZO ENCERRADO". A
 * conta em si é pura e testada em `_lib/countdown.ts`.
 *
 * Client Component de propósito, pelo mesmo motivo que `status` é campo
 * explícito no schema em vez de derivado da data: a página é pré-renderizada
 * no `next build`, então uma data lida no servidor congelaria o contador no
 * dia do deploy.
 *
 * `useSyncExternalStore` é o caminho oficial para valor que só existe no
 * cliente: o snapshot é a data de hoje ("AAAA-MM-DD") — uma string, estável
 * o dia inteiro, que o React compara por valor. O snapshot do servidor é
 * `null`, então o HTML estático leva `fallback` (a data de fim), que é também
 * o que continua valendo para quem navega sem JavaScript.
 */
export function CampaignCountdown({
  startsAt,
  endsAt,
  fallback,
}: {
  startsAt: string;
  endsAt: string;
  fallback: string;
}) {
  const todayIso = useSyncExternalStore(subscribe, getToday, getServerToday);

  if (!todayIso) {
    return <>{fallback}</>;
  }

  const countdown = getCountdown(todayIso, startsAt, endsAt);

  if (countdown.phase === "ended") {
    return <>PRAZO ENCERRADO</>;
  }

  const { days } = countdown;
  const dayNoun = days === 1 ? "DIA" : "DIAS";

  // Antes de abrir, o que interessa é quando começa; depois, quanto falta.
  return countdown.phase === "upcoming" ? (
    <>
      COMEÇA EM <span className="font-bold tabular-nums">{days}</span> {dayNoun}
    </>
  ) : (
    <>
      <span className="font-bold tabular-nums">{days}</span> {dayNoun}{" "}
      {days === 1 ? "RESTANTE" : "RESTANTES"}
    </>
  );
}

function getToday(): string {
  return toLocalIsoDate(new Date());
}

function getServerToday(): null {
  return null;
}

/** O contador é em dias: nada a notificar enquanto a página está aberta. */
function subscribe(): () => void {
  return () => {};
}
