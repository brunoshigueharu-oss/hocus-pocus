import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// O módulo guarda a promessa do script: cada teste precisa de um módulo novo.
async function freshLoader() {
  vi.resetModules();
  return (await import("./load-recaptcha")).loadRecaptcha;
}

function scripts() {
  return [...document.head.querySelectorAll<HTMLScriptElement>('script[src*="recaptcha"]')];
}

const api = { ready: (callback: () => void) => callback(), render: vi.fn(), reset: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  scripts().forEach((script) => script.remove());
  delete window.grecaptcha;
  vi.useRealTimers();
});

describe("loadRecaptcha", () => {
  it("põe na página o script Enterprise, em português, uma vez só", async () => {
    const loadRecaptcha = await freshLoader();
    const first = loadRecaptcha();
    const second = loadRecaptcha();

    expect(second).toBe(first);
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].src).toBe(
      "https://www.google.com/recaptcha/enterprise.js?render=explicit&hl=pt-BR",
    );

    window.grecaptcha = { enterprise: api };
    scripts()[0].dispatchEvent(new Event("load"));
    await expect(first).resolves.toBe(api);
  });

  it("falha quando o script é bloqueado e tenta de novo na próxima vez", async () => {
    const loadRecaptcha = await freshLoader();
    const first = loadRecaptcha();
    scripts()[0].dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow("não carregou");
    expect(scripts()).toHaveLength(0);

    const second = loadRecaptcha();
    window.grecaptcha = { enterprise: api };
    scripts()[0].dispatchEvent(new Event("load"));
    await expect(second).resolves.toBe(api);
  });

  it("falha quando o script carrega sem a API", async () => {
    const loadRecaptcha = await freshLoader();
    const pending = loadRecaptcha();
    scripts()[0].dispatchEvent(new Event("load"));
    await expect(pending).rejects.toThrow("sem a API");
  });

  it("desiste quando o Google não responde a tempo", async () => {
    const loadRecaptcha = await freshLoader();
    const pending = loadRecaptcha();
    window.grecaptcha = { enterprise: { ...api, ready: () => {} } };
    scripts()[0].dispatchEvent(new Event("load"));

    const rejection = expect(pending).rejects.toThrow("a tempo");
    await vi.advanceTimersByTimeAsync(15_000);
    await rejection;
  });

  it("depois do prazo estourado, reaproveita o script que já está na página", async () => {
    const loadRecaptcha = await freshLoader();
    const readyCallbacks: (() => void)[] = [];
    const lateApi = { ...api, ready: (callback: () => void) => void readyCallbacks.push(callback) };

    const first = loadRecaptcha();
    window.grecaptcha = { enterprise: lateApi };
    scripts()[0].dispatchEvent(new Event("load"));
    const rejection = expect(first).rejects.toThrow("a tempo");
    await vi.advanceTimersByTimeAsync(15_000);
    await rejection;

    const second = loadRecaptcha();
    expect(scripts()).toHaveLength(1);
    readyCallbacks.forEach((callback) => callback());
    await expect(second).resolves.toBe(lateApi);
  });
});
