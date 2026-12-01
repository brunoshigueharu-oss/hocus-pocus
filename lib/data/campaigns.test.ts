import { describe, expect, it } from "vitest";

import { getBookBySlugOrThrow } from "./books";
import { CAMPAIGN } from "./campaigns";

// O Wix Payments não aceita crowdfunding, e o Yanayag sai com ou sem meta: a
// página é de pré-venda, e a meta é de vendas. Texto novo da editora passa por
// aqui antes de ir ao ar.
const CROWDFUNDING_WORDING =
  /apoiador|apoie|apoiar|arrecad|financiamento|crowdfunding|catarse|meta (de|batida|alcançada|extra)/i;

describe("CAMPAIGN", () => {
  it("é uma pré-venda, e a meta não conta apoiadores", () => {
    expect(CAMPAIGN.kind).toBe("pre-venda");
    expect(CAMPAIGN.funding?.backers).toBeUndefined();
  });

  it("não usa vocabulário de financiamento coletivo", () => {
    expect(JSON.stringify(CAMPAIGN)).not.toMatch(CROWDFUNDING_WORDING);
  });

  it("vende as duas capas como pré-venda", () => {
    const slugs = [CAMPAIGN.bookSlug, CAMPAIGN.specialEdition?.bookSlug];
    expect(slugs).toEqual(["yanayag", "yanayag-noite"]);
    for (const slug of slugs) {
      expect(getBookBySlugOrThrow(slug!).status).toBe("pre-venda");
    }
  });
});
