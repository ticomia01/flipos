import { describe, expect, it } from "vitest";

describe("esqueleto", () => {
  it("roda testes e resolve o alias @", async () => {
    expect(1 + 1).toBe(2);
    const m = await import("@/engine/index");
    expect(m.VERSION).toBe("0.1.0");
  });
});
