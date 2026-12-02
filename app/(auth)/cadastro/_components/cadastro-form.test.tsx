import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";

const auth = vi.hoisted(() => {
  class MemberAuthError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return { register: vi.fn(), verifyEmail: vi.fn(), MemberAuthError };
});
const push = vi.hoisted(() => vi.fn());
const loadRecaptcha = vi.hoisted(() => vi.fn());

vi.mock("@/lib/wix/members-auth", () => auth);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("../_lib/load-recaptcha", () => ({ loadRecaptcha }));

import { CadastroForm } from "./cadastro-form";

const WIDGET_ID = 7;
const MISSING_CAPTCHA = "Marque a caixa “Não sou um robô”.";
const LOAD_FAILURE = "A verificação contra robôs não carregou";

const recaptcha = { ready: vi.fn(), render: vi.fn(), reset: vi.fn() };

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

async function fillPerson() {
  await fill("#name", "Ana Souza");
  await fill("#email", "ana@exemplo.com");
  await fill("#password", "senha-secreta");
}

async function submit() {
  await act(async () => {
    container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

async function mount() {
  root = createRoot(container);
  await act(async () => root.render(<CadastroForm />));
}

/** O que o Google chamaria: as opções passadas ao desenhar a caixa. */
function widget() {
  expect(recaptcha.render).toHaveBeenCalledOnce();
  return recaptcha.render.mock.calls[0][1];
}

async function tickCaptcha(token: string) {
  await act(async () => widget().callback(token));
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.register.mockReset();
  auth.verifyEmail.mockReset();
  push.mockReset();
  recaptcha.render.mockReset().mockReturnValue(WIDGET_ID);
  recaptcha.reset.mockReset();
  loadRecaptcha.mockReset().mockResolvedValue(recaptcha);
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe("CadastroForm", () => {
  it("nunca manda a senha pelo endereço da página, nem num envio sem JavaScript", async () => {
    await mount();

    expect(container.querySelector("form")!.method).toBe("post");
  });

  it("desenha a caixa com a chave da Wix", async () => {
    await mount();
    expect(widget().sitekey).toBe("6Ld0J8IcAAAAANyrnxzrRlX1xrrdXsOmsepUYosy");
  });

  it("não envia sem a caixa marcada, e avisa", async () => {
    await mount();
    await fillPerson();
    await submit();

    expect(auth.register).not.toHaveBeenCalled();
    expect(container.textContent).toContain(MISSING_CAPTCHA);
  });

  it("apaga o aviso quando a caixa é marcada", async () => {
    await mount();
    await fillPerson();
    await submit();
    await tickCaptcha("token-1");
    expect(container.textContent).not.toContain(MISSING_CAPTCHA);
  });

  it("cria a conta com o token da caixa, a caminho do perfil", async () => {
    // Conta criada: `register` leva a página para a Wix e nunca resolve.
    auth.register.mockImplementation(() => new Promise(() => {}));
    await mount();
    await fillPerson();
    await tickCaptcha("token-1");
    await submit();

    expect(auth.register).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
      password: "senha-secreta",
      captchaToken: "token-1",
      profile: { nickname: "Ana Souza" },
      returnTo: "/perfil",
    });
    expect(container.querySelector("button[type=submit]")?.textContent).toBe("Criando conta…");
  });

  it("depois de uma recusa pede a caixa de novo, porque o token vale uma vez só", async () => {
    auth.register.mockRejectedValue(new auth.MemberAuthError("emailAlreadyExists"));
    await mount();
    await fillPerson();
    await tickCaptcha("token-1");
    await submit();

    expect(container.textContent).toContain("Este e-mail já tem cadastro");
    expect(recaptcha.reset).toHaveBeenCalledWith(WIDGET_ID);

    await submit();
    expect(auth.register).toHaveBeenCalledOnce();
    expect(container.textContent).toContain(MISSING_CAPTCHA);
  });

  it("explica quando a Wix não aceita a verificação", async () => {
    auth.register.mockRejectedValue(new auth.MemberAuthError("captchaRejected"));
    await mount();
    await fillPerson();
    await tickCaptcha("token-velho");
    await submit();
    expect(container.textContent).toContain("A verificação contra robôs não valeu");
  });

  it("exige marcar de novo quando o token vence", async () => {
    await mount();
    await fillPerson();
    await tickCaptcha("token-1");
    await act(async () => widget()["expired-callback"]());
    await submit();

    expect(auth.register).not.toHaveBeenCalled();
    expect(container.textContent).toContain(MISSING_CAPTCHA);
  });

  it("avisa quando a caixa não carrega, sem pedir para marcar o que não aparece", async () => {
    loadRecaptcha.mockRejectedValue(new Error("bloqueado"));
    await mount();
    expect(container.textContent).toContain(LOAD_FAILURE);

    await fillPerson();
    await submit();
    expect(container.textContent).toContain(LOAD_FAILURE);
    expect(container.textContent).not.toContain(MISSING_CAPTCHA);
  });

  it("avisa quando o Google recusa desenhar a caixa", async () => {
    recaptcha.render.mockImplementation(() => {
      throw new Error("Invalid site key");
    });
    await mount();
    expect(container.textContent).toContain(LOAD_FAILURE);
  });

  it("leva o foco à caixa quando só ela falta", async () => {
    recaptcha.render.mockImplementation((target: HTMLElement) => {
      target.append(document.createElement("iframe"));
      return WIDGET_ID;
    });
    await mount();
    await fillPerson();
    await submit();
    expect(document.activeElement).toBe(container.querySelector("iframe"));
  });

  it("desenha uma caixa só no StrictMode, que monta duas vezes", async () => {
    root = createRoot(container);
    await act(async () =>
      root.render(
        <StrictMode>
          <CadastroForm />
        </StrictMode>,
      ),
    );
    expect(recaptcha.render).toHaveBeenCalledOnce();
  });

  it("não desenha nada quando a página fecha antes de o Google responder", async () => {
    let respond: (api: typeof recaptcha) => void = () => {};
    loadRecaptcha.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    await mount();
    await act(async () => root.unmount());
    await act(async () => respond(recaptcha));
    expect(recaptcha.render).not.toHaveBeenCalled();

    // O `afterEach` desmonta de novo: precisa de uma raiz viva.
    root = createRoot(container);
  });

  it("segue para o código do e-mail quando a Wix pede", async () => {
    auth.register.mockResolvedValue({ state: "REQUIRE_EMAIL_VERIFICATION", stateToken: "estado-1" });
    await mount();
    await fillPerson();
    await tickCaptcha("token-1");
    await submit();

    expect(container.querySelector("#code")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
