// lib/wix/member-context.tsx
"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { isMember, onSessionChangedElsewhere } from "./client";
import { getCurrentMember, logout as apiLogout, type WixMember } from "./members-auth";

/**
 * Quem está do outro lado. `loading` só existe até a primeira checagem
 * responder. `error`: a checagem falhou (rede, Wix fora do ar) com um token
 * de membro guardado — não se sabe se há alguém logado, então nada deve
 * tratar a pessoa como anônima.
 */
export type MemberStatus =
  | { state: "loading" }
  | { state: "anonymous" }
  | { state: "member"; member: WixMember }
  | { state: "error" };

type MemberContextValue = {
  status: MemberStatus;
  /** Refaz a checagem; o status só muda quando a resposta chega. Nunca
   * rejeita: uma falha vira o status `error`. */
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const ANONYMOUS: MemberStatus = { state: "anonymous" };
const CHECK_FAILED: MemberStatus = { state: "error" };

/** Sem token de membro, a resposta é definitiva: anônimo. Com token, quem
 * responde é a Wix — e uma falha dela não quer dizer "ninguém logado". */
async function checkMember(): Promise<MemberStatus> {
  if (!isMember()) return ANONYMOUS;
  try {
    const member = await getCurrentMember();
    return member ? { state: "member", member } : ANONYMOUS;
  } catch (error) {
    console.error(error);
    return CHECK_FAILED;
  }
}

const MemberContext = createContext<MemberContextValue | null>(null);

export function MemberProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<MemberStatus>({ state: "loading" });
  // Só a checagem mais recente decide o status: uma resposta atrasada da Wix
  // não pode desfazer o que veio depois dela (sair, ou a sessão de outra aba).
  // Quem espera por uma checagem que foi ultrapassada espera pela que decide.
  const latestCheck = useRef<{ settled: Promise<void> } | null>(null);

  const check = useCallback((trigger: "requested" | "background"): Promise<void> => {
    const thisCheck = { settled: Promise.resolve() };
    latestCheck.current = thisCheck;
    thisCheck.settled = (async () => {
      const checkedStatus = await checkMember();
      if (latestCheck.current !== thisCheck) {
        await latestCheck.current?.settled;
        return;
      }
      setStatus((current) =>
        // Em segundo plano ninguém pediu para conferir: uma falha passageira
        // não tira da tela a página de quem já estava reconhecido.
        trigger === "background" && checkedStatus.state === "error" && current.state === "member"
          ? current
          : checkedStatus,
      );
    })();
    return thisCheck.settled;
  }, []);

  const refresh = useCallback(() => check("requested"), [check]);

  useEffect(() => {
    void check("requested");
    // Entrar ou sair em outra aba vale para esta também.
    return onSessionChangedElsewhere(() => void check("background"));
  }, [check]);

  const logout = useCallback(async () => {
    latestCheck.current = null;
    setStatus(ANONYMOUS);
    await apiLogout();
  }, []);

  return (
    <MemberContext.Provider value={{ status, refresh, logout }}>{children}</MemberContext.Provider>
  );
}

export function useMember(): MemberContextValue {
  const ctx = useContext(MemberContext);
  if (!ctx) throw new Error("useMember must be used within <MemberProvider>");
  return ctx;
}
