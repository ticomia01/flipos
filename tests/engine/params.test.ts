import { describe, expect, it } from "vitest";
import { catItem, finishOf, makeCtx, prm, tplFor } from "@/engine/params";
import type { Project } from "@/engine/types";

const proj = (params: Project["params"]): Project => ({
  id: "p",
  name: "P",
  params,
});

describe("prm em cascata", () => {
  it("projeto → conta → padrão", () => {
    const ctx = makeCtx({ orgParams: { cont: 7 } });
    expect(prm(ctx, proj({ cont: 5 }), "cont")).toBe(5);
    expect(prm(ctx, proj({ cont: "" }), "cont")).toBe(7);
    expect(prm(ctx, proj({ cont: null }), "cont")).toBe(7);
    expect(prm(makeCtx(), null, "cont")).toBe(10);
    expect(prm(makeCtx(), null, "itbi_DF")).toBe(2);
  });
});

describe("catálogo", () => {
  it("preço base e ajustes da conta", () => {
    expect(catItem(makeCtx(), "piso")).toMatchObject({
      p: 180,
      mo: 0.3,
      cat: "06",
      unit: "m²",
    });
    expect(
      catItem(makeCtx({ catalogOverrides: { piso: 200 } }), "piso")?.p,
    ).toBe(200);
    const m = catItem(
      makeCtx({ catalogOverrides: { piso: { mo: 0.5 } } }),
      "piso",
    );
    expect(m?.p).toBe(180);
    expect(m?.mo).toBe(0.5);
    expect(catItem(makeCtx(), "inexistente")).toBeNull();
  });
  it("itens próprios da conta", () => {
    const ctx = makeCtx({
      customCatalog: [
        { key: "x1", desc: "Item X", unit: "un", cat: "11", p: 50, mo: 0.1 },
      ],
    });
    expect(catItem(ctx, "x1")?.p).toBe(50);
  });
  it("modelos e acabamento", () => {
    expect(tplFor(makeCtx(), "banheiro")[0]).toEqual(["demo_piso", "A"]);
    expect(
      tplFor(makeCtx({ templates: { banheiro: [["piso", "A"]] } }), "banheiro"),
    ).toEqual([["piso", "A"]]);
    expect(finishOf("medio")).toBe("intermediario");
    expect(finishOf("luxo")).toBe("luxo");
    expect(finishOf("herdar")).toBeNull();
  });
});
