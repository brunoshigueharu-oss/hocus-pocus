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

function Probe() {
  const { status } = useMember();
  return <output>{status.state}</output>;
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

    expect(container.textContent).toBe("anonymous");
    expect(auth.getCurrentMember).not.toHaveBeenCalled();
  });

  it("reconhece o membro do token guardado", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });

    await mount();

    expect(container.textContent).toBe("member");
  });

  it("fica em erro, e não anônimo, quando a checagem falha", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockRejectedValue(new TypeError("Failed to fetch"));

    await mount();

    expect(container.textContent).toBe("error");
  });

  it("passa a anônimo quando a pessoa sai em outra aba", async () => {
    setSessionTokens({ accessToken: "a", refreshToken: "r", expiresAt: Date.now() + 3_600_000 });
    auth.getCurrentMember.mockResolvedValue({ id: "member-1" });
    await mount();
    expect(container.textContent).toBe("member");

    // O que o navegador faz nesta aba quando outra apaga a sessão.
    await act(async () => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_STORAGE_KEY }));
    });

    expect(container.textContent).toBe("anonymous");
  });
});
