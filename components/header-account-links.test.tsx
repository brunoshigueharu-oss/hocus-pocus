import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ status: { state: "anonymous" } as unknown }));

vi.mock("@/lib/wix/member-context", () => ({ useMember: () => ({ status: session.status }) }));
vi.mock("./sign-out-button", () => ({ SignOutButton: () => <button>Sair</button> }));

import { HeaderAccountLinks } from "./header-account-links";

let container: HTMLDivElement;
let root: Root;

async function mount(status: unknown) {
  session.status = status;
  await act(() => root.render(<HeaderAccountLinks />));
}

const accountLink = () => container.querySelector<HTMLAnchorElement>('a[aria-label="Minha conta"]');

beforeEach(() => {
  Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

describe("HeaderAccountLinks", () => {
  it("leva quem não entrou ao login", async () => {
    await mount({ state: "anonymous" });

    expect(container.querySelector('a[aria-label="Entrar"]')!.getAttribute("href")).toBe("/login");
    expect(accountLink()).toBeNull();
  });

  it.each([
    ["Ana Silva", "AS"],
    ["Ana  Silva", "AS"],
    ["  ana", "A"],
    ["Ana Maria da Silva", "AM"],
  ])("mostra as iniciais de “%s”", async (nickname, initials) => {
    await mount({ state: "member", member: { profile: { nickname } } });

    expect(accountLink()!.textContent).toBe(initials);
    expect(accountLink()!.getAttribute("href")).toBe("/perfil");
  });

  it("usa o e-mail quando o nome está em branco", async () => {
    await mount({ state: "member", member: { profile: { nickname: "   " }, loginEmail: "bia@exemplo.com" } });

    expect(accountLink()!.textContent).toBe("B");
  });
});
