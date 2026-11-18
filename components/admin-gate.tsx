"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { RequireAuth } from "@/components/require-auth";
import { getAccessToken } from "@/lib/wix/client";

/** Gate das rotas de admin: exige login (`RequireAuth`) e depois confirma no
 * servidor que o membro está na coleção de admins. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AdminCheck>{children}</AdminCheck>
    </RequireAuth>
  );
}

async function fetchIsAdmin(): Promise<boolean> {
  try {
    const res = await fetch("/api/admin/check", {
      method: "POST",
      headers: { Authorization: await getAccessToken() },
    });
    const data: unknown = await res.json();
    return typeof data === "object" && data !== null && "isAdmin" in data && data.isAdmin === true;
  } catch {
    return false;
  }
}

function AdminCheck({ children }: { children: React.ReactNode }) {
  const [isAllowed, setIsAllowed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let isCancelled = false;
    fetchIsAdmin().then((isAdmin) => {
      if (isCancelled) return;
      if (isAdmin) setIsAllowed(true);
      else router.replace("/");
    });
    return () => {
      isCancelled = true;
    };
  }, [router]);

  if (!isAllowed) {
    return <div className="p-12 text-center text-muted-foreground">Verificando acesso…</div>;
  }

  return <>{children}</>;
}
