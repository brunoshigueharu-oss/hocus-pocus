import { useCallback, useEffect, useState } from "react";

import { useMember } from "@/lib/wix/member-context";

import { fetchMemberOrders, type MemberOrdersResult } from "../_lib/fetch-member-orders";

export type MemberOrdersState = { state: "loading" } | MemberOrdersResult;

/** Busca os pedidos de quem está logado assim que a conta monta; `retry`
 * refaz a busca a partir do "carregando". */
export function useMemberOrders(): { ordersState: MemberOrdersState; retry: () => void } {
  const { refresh } = useMember();
  const [ordersState, setOrdersState] = useState<MemberOrdersState>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isStale = false;
    fetchMemberOrders().then((result) => {
      if (!isStale) setOrdersState(result);
    });
    return () => {
      isStale = true;
    };
  }, [attempt]);

  // A sessão acabou do lado da Wix: refaz a checagem do membro, e o
  // `RequireAuth` da rota leva ao login se ela acabou mesmo.
  const isSignedOut = ordersState.state === "signed-out";
  useEffect(() => {
    if (isSignedOut) void refresh();
  }, [isSignedOut, refresh]);

  const retry = useCallback(() => {
    setOrdersState({ state: "loading" });
    setAttempt((previous) => previous + 1);
  }, []);

  return { ordersState, retry };
}
