import type { Metadata } from "next";

import { firstSearchParam } from "@/lib/search-params";

import { LoginReturn } from "./_components/login-return";

export const metadata: Metadata = {
  title: "Entrando",
  robots: { index: false },
};

/** Onde a Wix devolve a pessoa depois de autorizar o login (`LOGIN_RETURN_PATH`). */
export default async function LoginReturnPage({ searchParams }: PageProps<"/login/retorno">) {
  const params = await searchParams;
  return (
    <LoginReturn
      code={firstSearchParam(params.code)}
      state={firstSearchParam(params.state)}
      error={firstSearchParam(params.error)}
      errorDescription={firstSearchParam(params.error_description)}
    />
  );
}
