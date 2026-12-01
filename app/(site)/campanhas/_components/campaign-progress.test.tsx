import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Campaign } from "@/lib/data/schemas";

import { CampaignProgress } from "./campaign-progress";

// `lib/format` é `server-only` e não carrega fora do servidor.
vi.mock("@/lib/format", () => ({
  formatDate: (isoDate: string) => isoDate,
  formatDateRange: (startsAt: string, endsAt: string | null) => `${startsAt} a ${endsAt}`,
}));

const PRE_ORDER_NOTICE = "Pré-venda aberta";
const SHIPS_ANYWAY = "O livro sai mesmo se a meta não for batida.";

const brl = (amount: number) => ({ amount, currency: "BRL" as const });

const PRE_ORDER = {
  kind: "pre-venda",
  status: "ativa",
  startsAt: "2026-11-01",
  endsAt: null,
  description: "Um jovem amaldiçoado.",
} as Campaign;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function render(campaign: Campaign) {
  const isClosed = campaign.status === "encerrada";
  act(() => root.render(<CampaignProgress campaign={campaign} offers={[]} isClosed={isClosed} />));
}

function progressbar(): Element {
  return container.querySelector("[role=progressbar]")!;
}

describe("CampaignProgress", () => {
  it("pré-venda sem meta e sem prazo mostra só o aviso", () => {
    render(PRE_ORDER);
    expect(container.textContent).toContain(PRE_ORDER_NOTICE);
    expect(container.querySelector("[role=progressbar]")).toBeNull();
    expect(container.textContent).not.toMatch(/meta|arrecadad|restante|encerramento|2026/i);
  });

  it("pré-venda com meta e nenhuma venda convida, em vez de mostrar R$ 0", () => {
    render({ ...PRE_ORDER, funding: { goal: brl(2_100_000), raised: brl(0) } });
    expect(container.textContent).toContain("Seja um dos primeiros a reservar");
    expect(container.textContent).toMatch(/Meta de vendas: R\$\s?21\.000,00/);
    expect(container.textContent).toContain(SHIPS_ANYWAY);
    expect(container.textContent).not.toMatch(/R\$\s?0,00|arrecadad|apoiad/i);
    expect(progressbar().getAttribute("aria-valuenow")).toBe("0");
  });

  it("pré-venda com vendas mostra o valor vendido, sem falar em arrecadação", () => {
    render({ ...PRE_ORDER, funding: { goal: brl(2_100_000), raised: brl(525_000) } });
    expect(container.textContent).toMatch(/R\$\s?5\.250,00\s+em\s+vendas/);
    expect(container.textContent).not.toMatch(/arrecadad|apoiad|primeiros a reservar/i);
    expect(progressbar().getAttribute("aria-valuenow")).toBe("25");
  });

  it("pré-venda com prazo mostra também a linha de datas", () => {
    render({ ...PRE_ORDER, endsAt: "2099-01-31" });
    expect(container.textContent).toContain(PRE_ORDER_NOTICE);
    expect(container.textContent).toContain("2026-11-01 a 2099-01-31");
  });

  it("pré-venda encerrada ou ainda não aberta não se anuncia como aberta", () => {
    render({ ...PRE_ORDER, status: "encerrada" });
    expect(container.textContent).not.toContain(PRE_ORDER_NOTICE);
    render({ ...PRE_ORDER, status: "em-breve" });
    expect(container.textContent).not.toContain(PRE_ORDER_NOTICE);
  });

  it("campanha de financiamento coletivo segue com o bloco de arrecadação", () => {
    render({
      ...PRE_ORDER,
      kind: "lancamento",
      endsAt: "2099-01-31",
      funding: { goal: brl(100_000), raised: brl(50_000) },
    });
    expect(container.textContent).toContain("arrecadados até agora");
    expect(container.textContent).toMatch(/Meta: R\$\s?1\.000,00/);
    expect(container.textContent).not.toContain(SHIPS_ANYWAY);
    expect(progressbar().getAttribute("aria-valuenow")).toBe("50");
  });

  it("campanha de outro tipo, sem meta e sem data de fim, mantém a linha de prazo", () => {
    render({ ...PRE_ORDER, kind: "assinatura" });
    expect(container.textContent).not.toContain(PRE_ORDER_NOTICE);
    expect(container.textContent).toContain("Sem data de encerramento");
  });
});
