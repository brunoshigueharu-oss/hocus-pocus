import { describe, expect, it } from "vitest";

import type { Campaign } from "@/lib/data/schemas";

import { getFundingProgress } from "./funding";

function campaignWith(funding: Campaign["funding"]): Campaign {
  return { funding } as Campaign;
}

const brl = (amount: number) => ({ amount, currency: "BRL" as const });

describe("getFundingProgress", () => {
  it("não tem barra em campanha sem meta em dinheiro", () => {
    expect(getFundingProgress(campaignWith(undefined))).toBeUndefined();
  });

  it("arredonda a porcentagem e deixa os apoiadores em aberto quando não informados", () => {
    expect(getFundingProgress(campaignWith({ goal: brl(2_100_000), raised: brl(135_000) }))).toEqual({
      percent: 6,
      barPercent: 6,
      raised: 135_000,
      goal: 2_100_000,
      backers: undefined,
    });
  });

  it("limita a barra a 100% quando a meta é batida, sem mexer na porcentagem", () => {
    const progress = getFundingProgress(
      campaignWith({ goal: brl(100_000), raised: brl(150_000), backers: 12 }),
    );
    expect(progress).toMatchObject({ percent: 150, barPercent: 100, backers: 12 });
  });

  it("não divide por zero com meta zerada", () => {
    expect(getFundingProgress(campaignWith({ goal: brl(0), raised: brl(10) }))?.percent).toBe(0);
  });
});
