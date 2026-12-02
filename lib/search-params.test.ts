import { describe, expect, it } from "vitest";

import { firstSearchParam } from "./search-params";

describe("firstSearchParam", () => {
  it("devolve o texto como veio", () => {
    expect(firstSearchParam("/perfil")).toBe("/perfil");
    expect(firstSearchParam(undefined)).toBeUndefined();
  });

  it("fica com o primeiro valor de um parâmetro repetido", () => {
    expect(firstSearchParam(["/a", "/b"])).toBe("/a");
    expect(firstSearchParam([])).toBeUndefined();
  });
});
