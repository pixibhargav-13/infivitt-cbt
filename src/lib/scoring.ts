import type { AnswerValue, Attempt, Question, Test } from "./types";

export type Verdict = "correct" | "wrong" | "partial" | "skipped" | "pending";

export interface QResult {
  verdict: Verdict;
  marks: number;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "").replace(/[.]/g, "");

export function isAnswered(a: AnswerValue | undefined): boolean {
  if (a === undefined || a === null) return false;
  if (Array.isArray(a)) return a.length > 0;
  if (typeof a === "string") return a.trim().length > 0;
  return Object.keys(a).length > 0;
}

export function evaluate(q: Question, a: AnswerValue | undefined, negativeOn = true, manual?: number): QResult {
  if (q.type === "SHORT" || q.type === "LONG") {
    if (!isAnswered(a)) return { verdict: "skipped", marks: 0 };
    if (manual === undefined) return { verdict: "pending", marks: 0 };
    return { verdict: manual >= q.marks ? "correct" : manual > 0 ? "partial" : "wrong", marks: manual };
  }
  if (!isAnswered(a)) return { verdict: "skipped", marks: 0 };
  const neg = negativeOn ? -q.negative : 0;

  switch (q.type) {
    case "MCQ":
    case "TRUE_FALSE":
    case "ASSERTION": {
      const ok = Array.isArray(a) && a[0] === q.correct?.[0];
      return ok ? { verdict: "correct", marks: q.marks } : { verdict: "wrong", marks: neg };
    }
    case "MSQ": {
      const picked = new Set(a as string[]);
      const correct = new Set(q.correct ?? []);
      const wrongPick = [...picked].some((p) => !correct.has(p));
      if (wrongPick) return { verdict: "wrong", marks: neg };
      if (picked.size === correct.size) return { verdict: "correct", marks: q.marks };
      return { verdict: "partial", marks: Math.round((q.marks * picked.size * 100) / correct.size) / 100 };
    }
    case "FILL_BLANK": {
      const accepted = (q.answerText ?? "").split("|").map(norm);
      return accepted.includes(norm(String(a))) ? { verdict: "correct", marks: q.marks } : { verdict: "wrong", marks: neg };
    }
    case "NUMERIC": {
      const v = parseFloat(String(a));
      const ok = !Number.isNaN(v) && q.numeric && Math.abs(v - q.numeric.value) <= q.numeric.tolerance;
      return ok ? { verdict: "correct", marks: q.marks } : { verdict: "wrong", marks: neg };
    }
    case "MATCH": {
      const map = a as Record<number, number>;
      const pairs = q.pairs ?? [];
      const right = pairs.filter((_, i) => map[i] === i).length;
      if (right === pairs.length) return { verdict: "correct", marks: q.marks };
      if (right === 0) return { verdict: "wrong", marks: 0 };
      return { verdict: "partial", marks: Math.round((q.marks * right * 100) / pairs.length) / 100 };
    }
  }
  return { verdict: "skipped", marks: 0 };
}

export function testTotal(test: Test, qmap: Map<string, Question>) {
  return test.sections.reduce((s, sec) => s + sec.questionIds.reduce((t, id) => t + (qmap.get(id)?.marks ?? 0), 0), 0);
}

export function questionCount(test: Test) {
  return test.sections.reduce((s, sec) => s + sec.questionIds.length, 0);
}

export interface AttemptSummary {
  score: number;
  total: number;
  percent: number;
  correct: number;
  wrong: number;
  partial: number;
  skipped: number;
  pending: number;
  sections: { id: string; title: string; subjectId: string; score: number; total: number; correct: number; wrong: number; skipped: number }[];
  perQuestion: Record<string, QResult>;
  timeTaken: number; // seconds
}

export function summarise(attempt: Attempt, test: Test, qmap: Map<string, Question>): AttemptSummary {
  let score = 0, total = 0, correct = 0, wrong = 0, partial = 0, skipped = 0, pending = 0;
  const perQuestion: Record<string, QResult> = {};
  const sections = test.sections.map((sec) => {
    let ss = 0, st = 0, sc = 0, sw = 0, sk = 0;
    for (const id of sec.questionIds) {
      const q = qmap.get(id);
      if (!q) continue;
      const r = evaluate(q, attempt.answers[id], test.settings.negativeMarking, attempt.manualMarks[id]);
      perQuestion[id] = r;
      ss += r.marks;
      st += q.marks;
      if (r.verdict === "correct") { correct++; sc++; }
      else if (r.verdict === "wrong") { wrong++; sw++; }
      else if (r.verdict === "partial") partial++;
      else if (r.verdict === "pending") pending++;
      else { skipped++; sk++; }
    }
    score += ss;
    total += st;
    return { id: sec.id, title: sec.title, subjectId: sec.subjectId, score: round(ss), total: st, correct: sc, wrong: sw, skipped: sk };
  });
  const timeTaken = attempt.submittedAt
    ? Math.max(0, (new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000)
    : 0;
  return { score: round(score), total, percent: total ? round((Math.max(score, 0) / total) * 100) : 0, correct, wrong, partial, skipped, pending, sections, perQuestion, timeTaken };
}

export const round = (n: number) => Math.round(n * 100) / 100;

export function grade(percent: number) {
  if (percent >= 91) return { grade: "A1", color: "#0B8A5E" };
  if (percent >= 81) return { grade: "A2", color: "#0B8A5E" };
  if (percent >= 71) return { grade: "B1", color: "#0047BA" };
  if (percent >= 61) return { grade: "B2", color: "#0047BA" };
  if (percent >= 51) return { grade: "C1", color: "#B45309" };
  if (percent >= 41) return { grade: "C2", color: "#B45309" };
  if (percent >= 33) return { grade: "D", color: "#C2410C" };
  return { grade: "E", color: "#DC2626" };
}

/** Produce a plausible answer for seeded attempts. */
export function isCorrectForSeed(q: Question, ok: boolean, r: () => number): AnswerValue {
  switch (q.type) {
    case "MCQ":
    case "TRUE_FALSE":
    case "ASSERTION": {
      if (ok) return [q.correct![0]];
      const others = (q.options ?? []).filter((o) => o.id !== q.correct![0]);
      return [others[Math.floor(r() * others.length)].id];
    }
    case "MSQ":
      return ok ? [...q.correct!] : r() < 0.5 ? [q.correct![0]] : [q.correct![0], (q.options ?? []).find((o) => !q.correct!.includes(o.id))!.id];
    case "FILL_BLANK":
      return ok ? q.answerText!.split("|")[0] : "—";
    case "NUMERIC":
      return ok ? String(q.numeric!.value) : String(q.numeric!.value + 1 + Math.floor(r() * 5));
    case "MATCH": {
      const n = q.pairs?.length ?? 0;
      const m: Record<number, number> = {};
      for (let i = 0; i < n; i++) m[i] = ok ? i : (i + 1) % n;
      if (!ok && r() < 0.5) { m[0] = 0; m[1] = 1; m[2] = 3; m[3] = 2; }
      return m;
    }
    case "SHORT":
    case "LONG":
      return ok ? q.answerText ?? "" : "Partial answer written by the student.";
  }
}

export function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`;
}
