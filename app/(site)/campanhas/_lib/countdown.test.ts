import { describe, expect, it } from "vitest";

import { getCountdown, toLocalIsoDate } from "./countdown";

describe("getCountdown", () => {
  it("antes de abrir conta os dias até o início", () => {
    expect(getCountdown("2026-11-18", "2026-11-20", "2026-12-31")).toEqual({ phase: "upcoming", days: 2 });
  });

  it("aberta conta os dias restantes incluindo o de hoje", () => {
    expect(getCountdown("2026-11-18", "2026-11-01", "2026-11-30")).toEqual({ phase: "running", days: 13 });
  });

  it("no último dia ainda resta 1 dia", () => {
    expect(getCountdown("2026-11-30", "2026-11-01", "2026-11-30")).toEqual({ phase: "running", days: 1 });
  });

  it("no dia de abertura já está aberta", () => {
    expect(getCountdown("2026-11-01", "2026-11-01", "2026-11-01")).toEqual({ phase: "running", days: 1 });
  });

  it("depois do último dia está encerrada", () => {
    expect(getCountdown("2026-12-01", "2026-11-01", "2026-11-30")).toEqual({ phase: "ended" });
  });

  it("atravessa a virada do horário de verão sem perder um dia", () => {
    expect(getCountdown("2026-03-07", "2026-03-01", "2026-03-10")).toEqual({ phase: "running", days: 4 });
  });
});

describe("toLocalIsoDate", () => {
  it("usa a data local com zeros à esquerda", () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
