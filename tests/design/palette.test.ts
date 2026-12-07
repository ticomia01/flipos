import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory()
      ? files(p)
      : /\.(css|tsx?)$/.test(f)
        ? [p]
        : [];
  });
}

const RED =
  /#(f00|ff0000|e53935|dc2626|ef4444|b91c1c)\b|\b(text|bg|border)-red-/i;

describe("paleta aprovada", () => {
  it("não usa vermelho em nenhum arquivo de interface", () => {
    const bad = files("src").filter((f) => RED.test(readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });

  it("tokens têm teal, sálvia e coral do FlipOS Minimal", () => {
    const css = readFileSync("src/styles/tokens.css", "utf8");
    for (const c of ["#1e7883", "#a9bdbb", "#ee7256", "#9b3a25"])
      expect(css).toContain(c);
  });
});
