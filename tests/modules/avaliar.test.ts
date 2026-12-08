import { describe, expect, it } from "vitest";
import {
  QUESTIONS,
  cleanAvaliar,
  diligenceScore,
  pautaText,
  riskMargin,
  suggestedCap,
} from "@/modules/avaliar";

describe("diligência", () => {
  it("44 perguntas em 6 disciplinas, ids estáveis", () => {
    expect(QUESTIONS).toHaveLength(44);
    expect(new Set(QUESTIONS.map((q) => q.d)).size).toBe(6);
    expect(QUESTIONS[0].id).toBe("q1");
    expect(QUESTIONS.at(-1)!.id).toBe("q44");
  });

  it("tudo em aberto: risco 0, todos os bloqueadores pendentes", () => {
    const s = diligenceScore({});
    expect(s.indice).toBe(0);
    expect(s.cobertura).toBe(0);
    expect(s.bloqueadores.length).toBe(QUESTIONS.filter((q) => q.b).length);
    expect(riskMargin(s)).toBeCloseTo(0.05);
  });

  it("índice = peso em risco / peso respondido ou aberto, sem contar N/A", () => {
    const answers = Object.fromEntries(
      QUESTIONS.map((q) => [q.id, { st: "ok" as const }]),
    );
    answers.q1 = { st: "risco" } as never; // peso 3
    answers.q2 = { st: "na" } as never; // peso 3, sai da conta
    const total = QUESTIONS.reduce((a, q) => a + q.p, 0) - 3;
    const s = diligenceScore(answers);
    expect(s.indice).toBe(Math.round((3 / total) * 100));
    expect(s.cobertura).toBe(100);
    expect(s.bloqueadores).toEqual([]);
    expect(s.tone).toBe("pos");
  });

  it("teto sugerido aplica a folga e arredonda para mil", () => {
    const s = diligenceScore({});
    expect(suggestedCap(500000, s)).toBe(475000);
    expect(suggestedCap(null, s)).toBeNull();
    expect(suggestedCap(-1, s)).toBeNull();
  });

  it("folga máxima de 25%", () => {
    const answers = Object.fromEntries(
      QUESTIONS.map((q) => [q.id, { st: "risco" as const }]),
    );
    expect(riskMargin(diligenceScore(answers))).toBe(0.25);
  });

  it("pauta lista as pendências de peso alto por disciplina", () => {
    const t = pautaText("Apto 402", diligenceScore({}));
    expect(t).toMatch(/^Diligência: Apto 402/);
    expect(t).toContain("Jurídico (advogado):");
    expect(t).toContain("[bloqueador]");
    expect(t).not.toContain("Quantos habilitados no lote?"); // peso 1
  });

  it("limpeza descarta ids e status desconhecidos", () => {
    expect(
      cleanAvaliar({
        answers: { q1: { st: "x", obs: "a" }, nope: { st: "ok" }, q2: {} },
        tetoDecidido: "abc",
        parecer: 5,
      }),
    ).toEqual({
      answers: { q1: { obs: "a" } },
      tetoDecidido: null,
      parecer: "5",
    });
  });
});
