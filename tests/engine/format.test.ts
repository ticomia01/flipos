import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  brl,
  daysBetween,
  kBRL,
  num,
  parseBRL,
  pct,
  sum,
} from "@/engine/format";

const sp = (s: string) => s.replace(/ | /g, " ");

describe("parseBRL", () => {
  it("lê formatos brasileiros", () => {
    expect(parseBRL("1.234,56")).toBe(1234.56);
    expect(parseBRL("R$ 450.000")).toBe(450000);
    expect(parseBRL("12,5")).toBe(12.5);
    expect(parseBRL("12,5%")).toBe(12.5);
    expect(parseBRL("1234.56")).toBe(1234.56);
    expect(parseBRL("1.234")).toBe(1234);
    expect(parseBRL("-3,2")).toBe(-3.2);
    expect(parseBRL("0")).toBe(0);
  });
  it("devolve null para vazio ou lixo", () => {
    expect(parseBRL("")).toBeNull();
    expect(parseBRL("   ")).toBeNull();
    expect(parseBRL("abc")).toBeNull();
  });
});

describe("formatação", () => {
  it("moeda, porcentagem e números", () => {
    expect(sp(brl(1234.5))).toBe("R$ 1.235");
    expect(sp(brl(1234.5, 2))).toBe("R$ 1.234,50");
    expect(sp(brl(NaN))).toBe("R$ 0");
    expect(pct(0.125)).toBe("12,5%");
    expect(pct(NaN)).toBe("—");
    expect(pct(null)).toBe("—");
    expect(num(1234.567, 2)).toBe("1.234,57");
    expect(kBRL(1_250_000)).toBe("1,25 mi");
    expect(kBRL(450_000)).toBe("450 mil");
    expect(kBRL(950)).toBe("950");
  });
});

describe("datas", () => {
  it("soma dias e meses como o v9", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addMonths("2026-01-31", 1)).toBe("2026-03-03");
    expect(daysBetween("2026-01-01", "2026-03-01")).toBe(59);
  });
  it("sum ignora não numéricos", () => {
    expect(sum([{ v: 1 }, { v: Number.NaN }, { v: 2 }], (x) => x.v)).toBe(3);
    expect(sum(undefined, () => 1)).toBe(0);
  });
});
