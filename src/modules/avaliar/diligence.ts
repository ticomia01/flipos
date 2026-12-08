import {
  DISCIPLINES,
  QUESTIONS,
  type Discipline,
  type Question,
} from "./questions";

/** Resposta de uma pergunta. Sem `st` = em aberto. */
export const ANSWER_STATUS = {
  ok: "Ok",
  risco: "Risco",
  oport: "Oportunidade",
  na: "Não se aplica",
} as const;
export type AnswerStatus = keyof typeof ANSWER_STATUS;
export type Answer = { st?: AnswerStatus; obs?: string };

/** O que fica salvo no módulo "avaliar" do imóvel. */
export type AvaliarData = {
  answers: Record<string, Answer>;
  /** Teto de lance decidido pela equipe (R$). null = ainda não decidido. */
  tetoDecidido: number | null;
  parecer: string;
};
export const AVALIAR_EMPTY: AvaliarData = {
  answers: {},
  tetoDecidido: null,
  parecer: "",
};

export type DiligenceScore = {
  /** % do peso respondido que está marcado como risco (0–100). */
  indice: number;
  /** % das perguntas respondidas (inclui "não se aplica"). */
  cobertura: number;
  respondidas: number;
  total: number;
  riscos: { q: Question; a: Answer }[];
  oports: { q: Question; a: Answer }[];
  bloqueadores: Question[];
  /** Perguntas de peso ≥ 2 em aberto, por disciplina: a pauta da equipe. */
  pauta: Partial<Record<Discipline, Question[]>>;
  tone: "pos" | "warn" | "neg";
};

export function diligenceScore(
  answers: Record<string, Answer>,
): DiligenceScore {
  let pesoTotal = 0;
  let pesoRisco = 0;
  let abertas = 0;
  const riscos: DiligenceScore["riscos"] = [];
  const oports: DiligenceScore["oports"] = [];
  const bloqueadores: Question[] = [];
  const pauta: DiligenceScore["pauta"] = {};
  for (const q of QUESTIONS) {
    const a = answers[q.id] ?? {};
    if (a.st === "na") continue;
    pesoTotal += q.p;
    if (a.st === "risco") {
      pesoRisco += q.p;
      riscos.push({ q, a });
    } else if (a.st === "oport") oports.push({ q, a });
    else if (!a.st) {
      abertas++;
      if (q.b) bloqueadores.push(q);
      if (q.p >= 2) (pauta[q.d] ??= []).push(q);
    }
  }
  const total = QUESTIONS.length;
  const respondidas = total - abertas;
  const indice = pesoTotal ? Math.round((pesoRisco / pesoTotal) * 100) : 0;
  return {
    indice,
    cobertura: Math.round((respondidas / total) * 100),
    respondidas,
    total,
    riscos,
    oports,
    bloqueadores,
    pauta,
    tone: indice >= 25 ? "neg" : indice >= 10 ? "warn" : "pos",
  };
}

/**
 * Folga de risco aplicada ao teto de lance: o índice de risco, mais 5 pontos se houver
 * bloqueador em aberto, limitado a 25%. (Regra do app Flip.)
 */
export function riskMargin(s: DiligenceScore): number {
  return Math.min(0.25, s.indice / 100 + (s.bloqueadores.length ? 0.05 : 0));
}

/** Teto sugerido = preço máximo que bate a meta de margem (motor) menos a folga de risco. */
export function suggestedCap(maxPrice: number | null, s: DiligenceScore) {
  if (maxPrice == null || !Number.isFinite(maxPrice) || maxPrice <= 0)
    return null;
  return Math.floor((maxPrice * (1 - riskMargin(s))) / 1000) * 1000;
}

/** Pauta em texto simples, para copiar e mandar à equipe. */
export function pautaText(propName: string, s: DiligenceScore): string {
  const lines = [`Diligência: ${propName}`, ""];
  if (s.bloqueadores.length)
    lines.push(
      `Bloqueadores em aberto (${s.bloqueadores.length}): não dar lance antes de responder.`,
      "",
    );
  for (const [d, qs] of Object.entries(s.pauta) as [Discipline, Question[]][]) {
    lines.push(`${DISCIPLINES[d].label} (${DISCIPLINES[d].who}):`);
    for (const q of qs) lines.push(`- ${q.q}${q.b ? " [bloqueador]" : ""}`);
    lines.push("");
  }
  if (s.riscos.length) {
    lines.push("Riscos marcados:");
    for (const { q, a } of s.riscos)
      lines.push(`- ${q.q}${a.obs ? ` (${a.obs})` : ""}`);
  }
  return lines.join("\n").trim();
}

/** Limpa o que vem do navegador: só ids conhecidos, status válido, textos curtos. */
export function cleanAvaliar(raw: unknown): AvaliarData {
  const src = (raw ?? {}) as Partial<AvaliarData>;
  const answers: Record<string, Answer> = {};
  const ids = new Set(QUESTIONS.map((q) => q.id));
  for (const [id, a] of Object.entries(src.answers ?? {})) {
    if (!ids.has(id) || !a || typeof a !== "object") continue;
    const st = a.st && a.st in ANSWER_STATUS ? a.st : undefined;
    const obs = typeof a.obs === "string" ? a.obs.slice(0, 500) : undefined;
    if (st || obs)
      answers[id] = { ...(st ? { st } : {}), ...(obs ? { obs } : {}) };
  }
  const t = Number(src.tetoDecidido);
  return {
    answers,
    tetoDecidido:
      src.tetoDecidido == null || !Number.isFinite(t) || t < 0 ? null : t,
    parecer: String(src.parecer ?? "").slice(0, 20000),
  };
}
