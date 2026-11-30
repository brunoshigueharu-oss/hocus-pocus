import type { Campaign } from "@/lib/data/schemas";

export type FundingProgress = {
  /** Arrecadado / meta, arredondado. Pode passar de 100 em campanha batida. */
  percent: number;
  /** Largura da barra, limitada a 100 mesmo quando `percent` passa disso. */
  barPercent: number;
  /** Em centavos, como no schema — formatar só em `lib/format-price.ts`. */
  raised: number;
  goal: number;
  /** `undefined` = a editora ainda não informou quantas pessoas apoiaram. */
  backers: number | undefined;
};

/**
 * Deriva os números da barra de arrecadação. `undefined` = campanha sem meta
 * em dinheiro (evento presencial), e aí a barra não é renderizada.
 */
export function getFundingProgress(campaign: Campaign): FundingProgress | undefined {
  const funding = campaign.funding;
  if (!funding) {
    return undefined;
  }

  // Meta zerada não deveria existir, mas dividir por ela renderia `Infinity%`.
  const percent =
    funding.goal.amount > 0
      ? Math.round((funding.raised.amount / funding.goal.amount) * 100)
      : 0;

  return {
    percent,
    barPercent: Math.min(percent, 100),
    raised: funding.raised.amount,
    goal: funding.goal.amount,
    backers: funding.backers,
  };
}
