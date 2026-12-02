import type { Metadata } from "next";

import { LoginReturn } from "./_components/login-return";

export const metadata: Metadata = {
  title: "Entrando",
  robots: { index: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Só o primeiro valor: a Wix manda cada parâmetro uma vez. */
function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Onde a Wix devolve a pessoa depois de autorizar o login (`LOGIN_RETURN_PATH`). */
export default async function LoginReturnPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  return (
    <LoginReturn
      code={firstValue(params.code)}
      state={firstValue(params.state)}
      error={firstValue(params.error)}
      errorDescription={firstValue(params.error_description)}
    />
  );
}
