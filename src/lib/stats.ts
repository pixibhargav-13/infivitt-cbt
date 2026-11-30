"use client";

import { useMemo } from "react";
import { useStore } from "./store";
import { summarise, type AttemptSummary } from "./scoring";
import type { Attempt, Question, Test } from "./types";

export interface ScoredAttempt {
  attempt: Attempt;
  summary: AttemptSummary;
}

export interface TestReport {
  test: Test;
  scored: ScoredAttempt[];
  total: number;
  avg: number;
  highest: number;
  lowest: number;
  passRate: number;
  appeared: number;
  eligible: number;
  pendingEval: number;
}

export function buildReport(test: Test, attempts: Attempt[], qmap: Map<string, Question>, eligible: number): TestReport {
  const scored = attempts
    .filter((a) => a.testId === test.id && a.submittedAt)
    .map((attempt) => ({ attempt, summary: summarise(attempt, test, qmap) }))
    .sort((a, b) => b.summary.score - a.summary.score);
  const total = scored[0]?.summary.total ?? test.sections.reduce((s, sec) => s + sec.questionIds.reduce((t, id) => t + (qmap.get(id)?.marks ?? 0), 0), 0);
  const pcts = scored.map((s) => s.summary.percent);
  return {
    test,
    scored,
    total,
    avg: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0,
    highest: pcts.length ? Math.max(...pcts) : 0,
    lowest: pcts.length ? Math.min(...pcts) : 0,
    passRate: pcts.length ? Math.round((pcts.filter((p) => p >= 33).length / pcts.length) * 100) : 0,
    appeared: scored.length,
    eligible,
    pendingEval: scored.reduce((s, x) => s + x.summary.pending, 0),
  };
}

export function useReports() {
  const tests = useStore((s) => s.tests);
  const attempts = useStore((s) => s.attempts);
  const questions = useStore((s) => s.questions);
  const students = useStore((s) => s.students);
  return useMemo(() => {
    const qmap = new Map(questions.map((q) => [q.id, q]));
    const reports = new Map<string, TestReport>();
    for (const t of tests) {
      const eligible = students.filter((s) => s.classId === t.classId && t.sectionsFor.includes(s.section) && s.status === "Active").length;
      reports.set(t.id, buildReport(t, attempts, qmap, eligible));
    }
    return { reports, qmap };
  }, [tests, attempts, questions, students]);
}

/** Per-student analytics across every submitted attempt. */
export function useStudentAnalytics(studentId?: string) {
  const tests = useStore((s) => s.tests);
  const attempts = useStore((s) => s.attempts);
  const subjects = useStore((s) => s.subjects);
  const { reports, qmap } = useReports();
  return useMemo(() => {
    const mine = attempts
      .filter((a) => a.studentId === studentId && a.submittedAt)
      .map((a) => ({ a, t: tests.find((t) => t.id === a.testId)! }))
      .filter((x) => x.t)
      .sort((x, y) => x.a.submittedAt!.localeCompare(y.a.submittedAt!));
    const trend = mine.map(({ a, t }) => ({ label: t.title.split("–")[0].trim().slice(0, 16), value: summarise(a, t, qmap).percent, classAvg: reports.get(t.id)!.avg, test: t }));
    const bySubject = new Map<string, { got: number; max: number; n: number }>();
    const byChapter = new Map<string, { right: number; n: number; subjectId: string }>();
    let time = 0, timeN = 0;
    for (const { a, t } of mine) {
      const s = summarise(a, t, qmap);
      for (const sec of t.sections) {
        for (const id of sec.questionIds) {
          const q = qmap.get(id);
          const r = s.perQuestion[id];
          if (!q || !r || r.verdict === "pending") continue;
          const sub = bySubject.get(q.subjectId) ?? { got: 0, max: 0, n: 0 };
          bySubject.set(q.subjectId, { got: sub.got + Math.max(0, r.marks), max: sub.max + q.marks, n: sub.n + 1 });
          const ch = byChapter.get(q.chapterId) ?? { right: 0, n: 0, subjectId: q.subjectId };
          byChapter.set(q.chapterId, { ...ch, right: ch.right + (r.verdict === "correct" ? 1 : r.verdict === "partial" ? 0.5 : 0), n: ch.n + 1 });
          if (a.timeSpent[id]) { time += a.timeSpent[id]; timeN++; }
        }
      }
    }
    const subjectsOut = [...bySubject.entries()].map(([id, v]) => ({ subject: subjects.find((s) => s.id === id), pct: Math.round((v.got / v.max) * 100), n: v.n })).filter((x) => x.subject);
    const chapters = [...byChapter.entries()].map(([id, v]) => ({ id, subjectId: v.subjectId, pct: Math.round((v.right / v.n) * 100), n: v.n }));
    return { mine, trend, subjects: subjectsOut, chapters, avgTime: timeN ? Math.round(time / timeN) : 0 };
  }, [attempts, tests, subjects, studentId, reports, qmap]);
}

/** Rank of a student within a test (1-based) and percentile. */
export function rankOf(report: TestReport, studentId: string) {
  const idx = report.scored.findIndex((s) => s.attempt.studentId === studentId);
  if (idx < 0) return null;
  const n = report.scored.length;
  const below = report.scored.filter((s) => s.summary.score < report.scored[idx].summary.score).length;
  return { rank: idx + 1, of: n, percentile: n > 1 ? Math.round((below / (n - 1)) * 1000) / 10 : 100 };
}
