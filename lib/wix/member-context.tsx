// lib/wix/member-context.tsx
"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { isMember } from "./client";
import { getCurrentMember, logout as apiLogout, type WixMember } from "./members-auth";

/** Quem está do outro lado. `loading` só existe até a primeira checagem
 * resolver — depois é sempre `anonymous` ou `member`. */
export type MemberStatus =
  | { state: "loading" }
  | { state: "anonymous" }
  | { state: "member"; member: WixMember };

type MemberContextValue = {
  status: MemberStatus;
  refresh: () => Promise<void>;
  logout: (returnTo?: string) => Promise<void>;
};

const ANONYMOUS: MemberStatus = { state: "anonymous" };

async function loadStatus(): Promise<MemberStatus> {
  const member = isMember() ? await getCurrentMember() : null;
  return member ? { state: "member", member } : ANONYMOUS;
}

const MemberContext = createContext<MemberContextValue | null>(null);

export function MemberProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<MemberStatus>({ state: "loading" });

  const refresh = useCallback(async () => {
    setStatus(await loadStatus());
  }, []);

  useEffect(() => {
    // Falha na checagem inicial (rede, Wix fora) vira `anonymous`: não há a
    // quem relatar, e o site segue navegável.
    loadStatus()
      .catch(() => ANONYMOUS)
      .then(setStatus);
  }, []);

  const logout = useCallback(async (returnTo?: string) => {
    setStatus(ANONYMOUS);
    await apiLogout(returnTo);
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
