import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";

const auth = vi.hoisted(() => ({ finishLoginAtWix: vi.fn() }));
const replace = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("@/lib/wix/members-auth", () => auth);
vi.mock("@/lib/wix/member-context", () => ({ useMember: () => ({ refresh }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

import { clearSession, setSessionTokens } from "@/lib/wix/client";

import { LoginReturn } from "./login-return";

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

async function mount(element: React.ReactElement) {
  root = createRoot(container);
  await act(async () => root.render(element));
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.finishLoginAtWix.mockReset();
  replace.mockReset();
  refresh.mockClear();
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  clearSession();
  vi.restoreAllMocks();
});

describe("LoginReturn", () => {
  it("fecha o login com o que a Wix mandou e leva ao destino", async () => {
    auth.finishLoginAtWix.mockResolvedValue("/checkout");
    await mount(<LoginReturn code="codigo-1" state="estado-1" />);

    expect(auth.finishLoginAtWix).toHaveBeenCalledWith({ code: "codigo-1", state: "estado-1" });
    expect(refresh).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/checkout");
  });

  it("troca destino inseguro pelo perfil", async () => {
    auth.finishLoginAtWix.mockResolvedValue("//evil.example");
    await mount(<LoginReturn code="codigo-1" state="estado-1" />);
    expect(replace).toHaveBeenCalledWith("/perfil");
  });

  it("usa o código uma vez só no StrictMode, que roda o efeito duas vezes", async () => {
    auth.finishLoginAtWix.mockResolvedValue("/perfil");
    await mount(
      <StrictMode>
        <LoginReturn code="codigo-1" state="estado-1" />
      </StrictMode>,
    );
    expect(auth.finishLoginAtWix).toHaveBeenCalledOnce();
  });

  it("leva ao perfil quem recarrega a página de volta depois de já ter entrado", async () => {
    setSessionTokens({ accessToken: "membro", refreshToken: "renova", expiresAt: Date.now() + 3_600_000 });
    auth.finishLoginAtWix.mockRejectedValue(new Error("nada pendente"));
    await mount(<LoginReturn code="codigo-1" state="estado-1" />);

    expect(replace).toHaveBeenCalledWith("/perfil");
    expect(container.textContent).not.toContain("Não deu para entrar");
  });

  it("oferece voltar ao login quando a volta falha", async () => {
    auth.finishLoginAtWix.mockRejectedValue(new Error("state diferente"));
    await mount(<LoginReturn code="codigo-1" state="estado-forjado" />);

    expect(container.textContent).toContain("Não deu para entrar");
    expect(container.querySelector('a[href="/login"]')).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });
});
