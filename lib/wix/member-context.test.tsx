import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ getCurrentMember: vi.fn(), logout: vi.fn() }));

vi.mock("./members-auth", () => auth);

import { clearSession, setSessionTokens } from "./client";
import { WIX_CLIENT_ID } from "./config";
import { MemberProvider, useMember } from "./member-context";

const TOKEN_STORAGE_KEY = `wix-visitor-token-${WIX_CLIENT_ID}`;

let container: HTMLDivElement;
let root: Root;

/** Promessa do último `refresh()` pedido pelo botão do `Probe`. */
const requested: { refresh: Promise<void> | null } = { refresh: null };

function Probe() {
  const { status, refresh } = useMember();
  return (
    <>
      <output>{status.state}</output>
      <button
        onClick={() => {
          requested.refresh = refresh();
        }}
      >
        refresh
      </button>
    </>
  );
}

const state = () => container.querySelector("output")!.textContent;

/** O que o navegador faz nesta aba quando outra grava a sessão. */
async function sessionChangesElsewhere(change: () => void = () => {}) {
  await act(async () => {
    change();
    window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_STORAGE_KEY }));
  });
}

/** Faz a próxima checagem na Wix esperar até o teste responder. */
function holdNextCheck(): (member: unknown) => void {
  let answer!: (member: unknown) => void;
  auth.getCurrentMember.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return answer;
}

async function mount() {
  await act(() =>
    root.render(
      <MemberProvider>
        <Probe />
      </MemberProvider>,
    ),
  );
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.getCurrentMember.mockReset();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  clearSession();
  vi.restoreAllMocks();
});

describe("MemberProvider", () => {
  it("é anônimo sem token de membro, sem perguntar à Wix", async () => {
    await mount();

    expect(state()).toBe("anonymous");
    expect(auth.getCurrentMember).not.toHaveBeenCalled();
  });

  it("reconhece o membro do token guardado", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });

    await mount();

    expect(state()).toBe("member");
  });

  it("fica em erro, e não anônimo, quando a checagem falha", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockRejectedValue(new TypeError("Failed to fetch"));

    await mount();

    expect(state()).toBe("error");
  });

  it("passa a anônimo quando a pessoa sai em outra aba", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });
    await mount();
    expect(state()).toBe("member");

    await sessionChangesElsewhere(() => localStorage.removeItem(TOKEN_STORAGE_KEY));

    expect(state()).toBe("anonymous");
  });

  it("não deixa uma resposta atrasada da Wix desfazer a saída feita em outra aba", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });
    await mount();

    // Outra aba renova o token: esta refaz a checagem, e a Wix demora.
    const answerSlowCheck = holdNextCheck();
    await sessionChangesElsewhere();

    // Antes da resposta, a pessoa sai na outra aba.
    await sessionChangesElsewhere(() => localStorage.removeItem(TOKEN_STORAGE_KEY));
    expect(state()).toBe("anonymous");

    await act(async () => answerSlowCheck({ id: "member-1" }));
    expect(state()).toBe("anonymous");
  });

  it("mantém a página do membro quando a checagem em segundo plano falha", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });
    await mount();

    // Outra aba renova o token bem na hora de uma oscilação da rede.
    auth.getCurrentMember.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await sessionChangesElsewhere();

    expect(auth.getCurrentMember).toHaveBeenCalledTimes(2);
    expect(state()).toBe("member");
  });

  it("vai para erro quando a checagem que alguém pediu falha", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });
    await mount();

    auth.getCurrentMember.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await act(async () => container.querySelector("button")!.click());

    expect(state()).toBe("error");
  });

  it("quem pediu a checagem espera pela que decide, não pela que foi ultrapassada", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await mount();
    expect(state()).toBe("error");

    const answerRequestedCheck = holdNextCheck();
    await act(async () => container.querySelector("button")!.click());
    let hasRefreshSettled = false;
    void requested.refresh!.then(() => {
      hasRefreshSettled = true;
    });

    // Outra aba grava a sessão no meio do pedido: uma checagem nova assume.
    const answerLatestCheck = holdNextCheck();
    await sessionChangesElsewhere();

    await act(async () => answerRequestedCheck({ id: "member-1" }));
    expect(hasRefreshSettled).toBe(false);
    expect(state()).toBe("error");

    await act(async () => answerLatestCheck({ id: "member-1" }));
    expect(hasRefreshSettled).toBe(true);
    expect(state()).toBe("member");
  });
});
