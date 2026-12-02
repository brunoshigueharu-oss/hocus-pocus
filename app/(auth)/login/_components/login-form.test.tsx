import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";

const auth = vi.hoisted(() => {
  class MemberAuthError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return { login: vi.fn(), verifyEmail: vi.fn(), MemberAuthError };
});

vi.mock("@/lib/wix/members-auth", () => auth);

/** Quando a Wix aceita a entrada, `login`/`verifyEmail` levam a página para a
 * Wix e nunca resolvem. */
const leavesForWix = () => new Promise(() => {});

import { LoginForm } from "./login-form";

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

// React escuta o setter nativo: atribuir `.value` direto não dispara onChange.
const setNativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

async function fill(selector: string, value: string) {
  const input = container.querySelector<HTMLInputElement>(selector)!;
  expect(input).toBeTruthy();
  await act(async () => {
    setNativeValue.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

async function mount(redirectTo?: string) {
  root = createRoot(container);
  await act(() => root.render(<LoginForm redirectTo={redirectTo} />));
}

async function signIn() {
  await fill("#email", "ana@exemplo.com");
  await fill("#password", "senha-secreta");
  await submit();
}

async function clickButton(label: string) {
  const button = [...container.querySelectorAll("button")].find((candidate) => candidate.textContent === label)!;
  expect(button).toBeTruthy();
  await act(async () => button.click());
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.login.mockReset();
  auth.verifyEmail.mockReset();
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe("LoginForm", () => {
  it("nunca manda a senha pelo endereço da página, nem num envio sem JavaScript", async () => {
    await mount();

    expect(container.querySelector("form")!.method).toBe("post");
  });

  it("entra levando o destino seguro pedido e fica em “Entrando…” até a página sair", async () => {
    auth.login.mockImplementation(leavesForWix);
    await mount("/checkout");
    await signIn();
    expect(auth.login).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
      password: "senha-secreta",
      returnTo: "/checkout",
    });
    expect(container.querySelector("button[type=submit]")?.textContent).toBe("Entrando…");
  });

  it("ignora destino externo", async () => {
    auth.login.mockImplementation(leavesForWix);
    await mount("//evil.example");
    await signIn();
    expect(auth.login).toHaveBeenCalledWith(expect.objectContaining({ returnTo: "/perfil" }));
  });

  it("pede o código quando o Wix exige verificação e conclui preservando o destino", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-1" });
    auth.verifyEmail.mockImplementation(leavesForWix);
    await mount("/checkout");
    await signIn();

    expect(container.querySelector("#code")).toBeTruthy();

    await fill("#code", "123456");
    await submit();

    expect(auth.verifyEmail).toHaveBeenCalledWith("123456", "token-1", "/checkout");
  });

  it("mantém a etapa do código quando ele é inválido e deixa tentar de novo", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-1" });
    auth.verifyEmail.mockRejectedValueOnce(new Error("invalid code")).mockImplementation(leavesForWix);
    await mount();
    await signIn();
    await fill("#code", "000000");
    await submit();

    expect(container.textContent).toContain("Código inválido ou expirado");

    await fill("#code", "123456");
    await submit();
    expect(auth.verifyEmail).toHaveBeenLastCalledWith("123456", "token-1", "/perfil");
  });

  it("oferece volta ao login quando o código expirou", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-1" });
    auth.verifyEmail.mockRejectedValue(new Error("expired"));
    await mount();
    await signIn();
    await fill("#code", "123456");
    await submit();
    await clickButton("Voltar ao login");

    expect(container.querySelector("#email")).toBeTruthy();
    expect(container.querySelector("#code")).toBeNull();
  });

  it("fica no formulário quando a resposta do Wix não serve (ex.: verificação sem token)", async () => {
    // `login` valida a resposta: sem `stateToken` ela é rejeitada lá, e nunca
    // chega a existir uma etapa de código sem saída.
    auth.login.mockRejectedValue(new Error("resposta inválida"));
    await mount();
    await signIn();

    expect(container.querySelector("#code")).toBeNull();
    expect(container.textContent).toContain("Não foi possível entrar");
    expect(container.querySelector("#email")).toBeTruthy();
  });

  it("explica a aprovação pendente sem mandar conferir o e-mail", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_OWNER_APPROVAL" });
    await mount();
    await signIn();

    expect(container.textContent).toContain("aguardando aprovação");
    expect(container.textContent).not.toContain("Verifique seu e-mail");
    expect(container.querySelector("#code")).toBeNull();
  });

  it("retoma a verificação numa nova abertura do login", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-1" });
    await mount();
    await signIn();
    expect(container.querySelector("#code")).toBeTruthy();

    await act(() => root.unmount());
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-2" });
    auth.verifyEmail.mockImplementation(leavesForWix);
    await mount();
    await signIn();
    await fill("#code", "654321");
    await submit();

    expect(auth.verifyEmail).toHaveBeenCalledWith("654321", "token-2", "/perfil");
  });

  it("explica quando o navegador não deixa guardar a entrada", async () => {
    auth.login.mockRejectedValue(new auth.MemberAuthError("loginInterrupted"));
    await mount();
    await signIn();
    expect(container.textContent).toContain("Seu navegador não deixou o site guardar a entrada");
  });

  it("não chama de inválido um código já aceito quando o navegador bloqueia a entrada", async () => {
    auth.login.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "token-1" });
    auth.verifyEmail.mockRejectedValue(new auth.MemberAuthError("loginInterrupted"));
    await mount();
    await signIn();
    await fill("#code", "123456");
    await submit();

    expect(container.textContent).toContain("E-mail confirmado");
    expect(container.textContent).not.toContain("Código inválido");
  });

  it("mostra credenciais incorretas", async () => {
    auth.login.mockRejectedValue(new auth.MemberAuthError("invalidCredentials"));
    await mount();
    await signIn();
    expect(container.textContent).toContain("E-mail ou senha incorretos.");
  });
});
