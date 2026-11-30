"use client";

/**
 * Student-side data that only the server can compute: a student never receives classmates'
 * attempts or the question bank, so ranks, class averages, analytics and answer keys come from the
 * analytics and result endpoints, adapted to the shapes the student screens already use.
 */
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { get } from "./api";
import { sid, toAnswerValue, type AnswerPayload } from "./adapters";
import { useStore } from "./store";
import type { AnswerValue, Difficulty, Option, Question, QuestionType, QStatus, Subject, Test } from "./types";
import type { QResult, Verdict } from "./scoring";

/* ---------- analytics ---------- */

interface TrendPointDto {
  testId: number; title: string; label?: string; percent: number; classAvg: number; rank?: number; outOf?: number;
  percentile?: number; attemptId?: number; score?: number; total?: number; pending?: number; submittedAt?: string;
}
interface AnalyticsDto {
  testsTaken: number; avgPercent: number; bestPercent: number; avgTimeSec: number;
  trend: TrendPointDto[];
  subjects: { subjectId: number; pct: number; n: number }[];
  chapters: { chapterId: number; subjectId: number; pct: number; n: number }[];
}

export interface TrendItem {
  label: string;
  value: number;
  classAvg: number;
  test: Test;
  rank?: number;
  of?: number;
  percentile?: number;
  score: number;
  total: number;
  pending: number;
  attemptId: string;
  submittedAt: string;
}

const useAnalyticsCache = create<{ data: AnalyticsDto | null; at: number }>(() => ({ data: null, at: 0 }));
let loadingAnalytics: Promise<void> | null = null;

/** The signed-in student's analytics, in the shape of the old useStudentAnalytics(). */
export function useMyAnalytics() {
  const role = useStore((s) => s.session.role);
  const tests = useStore((s) => s.tests);
  const subjects = useStore((s) => s.subjects);
  const data = useAnalyticsCache((s) => s.data);

  useEffect(() => {
    if (role !== "student") return;
    // Re-fetch when the screen opens; results change after submits and teacher marking.
    if (loadingAnalytics || Date.now() - useAnalyticsCache.getState().at < 5000) return;
    loadingAnalytics = get<AnalyticsDto>("/api/v1/student/analytics")
      .then((d) => useAnalyticsCache.setState({ data: d, at: Date.now() }))
      .catch(() => undefined)
      .finally(() => {
        loadingAnalytics = null;
      });
  }, [role]);

  return useMemo(() => {
    const testMap = new Map(tests.map((t) => [t.id, t]));
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const trend: TrendItem[] = (data?.trend ?? [])
      .filter((p) => testMap.has(sid(p.testId)))
      .map((p) => ({
        label: p.label ?? p.title.slice(0, 16),
        value: p.percent,
        classAvg: p.classAvg,
        test: testMap.get(sid(p.testId))!,
        rank: p.rank,
        of: p.outOf,
        percentile: p.percentile,
        score: p.score ?? 0,
        total: p.total ?? 0,
        pending: p.pending ?? 0,
        attemptId: sid(p.attemptId),
        submittedAt: p.submittedAt ?? "",
      }));
    const subjectsOut = (data?.subjects ?? [])
      .map((s) => ({ subject: subjectMap.get(sid(s.subjectId)) as Subject | undefined, pct: s.pct, n: s.n }))
      .filter((x) => x.subject);
    const chapters = (data?.chapters ?? []).map((c) => ({ id: sid(c.chapterId), subjectId: sid(c.subjectId), pct: c.pct, n: c.n }));
    return { loaded: !!data, trend, subjects: subjectsOut, chapters, avgTime: data?.avgTimeSec ?? 0 };
  }, [data, tests, subjects]);
}

export const invalidateMyAnalytics = () => useAnalyticsCache.setState({ at: 0 });
export const clearMyAnalytics = () => useAnalyticsCache.setState({ data: null, at: 0 });

// Another account signing in on this tab must never see the previous student's figures.
useStore.subscribe((s, prev) => {
  if (s.session.userId !== prev.session.userId) clearMyAnalytics();
});

/* ---------- one result ---------- */

interface ResultQuestionDto {
  questionId: number; sectionId: number; number: number; type: QuestionType; subjectId?: number; chapterId?: number;
  text: string; reason?: string; options?: Option[]; pairs?: { left: string; right: string }[]; marks: number; negative: number;
  answer?: AnswerPayload; status: QStatus; verdict: Verdict; awarded: number; timeSpentSec: number; correct?: string[];
  answerText?: string; numericValue?: number; numericTolerance?: number; explanation?: string;
}
interface AttemptResultDto {
  attemptId: number; testId: number; submittedAt?: string; submitReason?: string; timeTakenSec?: number;
  resultVisible: boolean; solutionsVisible: boolean;
  summary?: { score: number; total: number; percent: number; correct: number; wrong: number; partial: number; skipped: number; pending: number };
  sections?: { id: number; title: string; subjectId: number; score: number; total: number; correct: number; wrong: number; skipped: number }[];
  rank?: number; outOf?: number; percentile?: number; classAverage?: number; highest?: number;
  questions?: ResultQuestionDto[];
}

export interface MyResult {
  submittedAt?: string;
  resultVisible: boolean;
  solutionsVisible: boolean;
  summary: {
    score: number; total: number; percent: number; correct: number; wrong: number; partial: number; skipped: number; pending: number;
    sections: { id: string; title: string; subjectId: string; score: number; total: number; correct: number; wrong: number; skipped: number }[];
    perQuestion: Record<string, QResult>;
    timeTaken: number;
  };
  rank: { rank: number; of: number; percentile: number } | null;
  classAvg: number;
  highest: number;
  questionIds: string[];
  questions: Map<string, Question>;
  answers: Record<string, AnswerValue>;
  timeSpent: Record<string, number>;
}

function toMyResult(d: AttemptResultDto): MyResult {
  const questions = new Map<string, Question>();
  const answers: Record<string, AnswerValue> = {};
  const timeSpent: Record<string, number> = {};
  const perQuestion: Record<string, QResult> = {};
  for (const q of d.questions ?? []) {
    const id = sid(q.questionId);
    questions.set(id, {
      id, subjectId: sid(q.subjectId), chapterId: sid(q.chapterId), topic: "", type: q.type, text: q.text,
      ...(q.reason ? { reason: q.reason } : {}),
      ...(q.options?.length ? { options: q.options } : {}),
      ...(q.correct?.length ? { correct: q.correct } : {}),
      ...(q.answerText ? { answerText: q.answerText } : {}),
      ...(q.numericValue !== undefined && q.numericValue !== null ? { numeric: { value: q.numericValue, tolerance: q.numericTolerance ?? 0 } } : {}),
      ...(q.pairs?.length ? { pairs: q.pairs } : {}),
      explanation: q.explanation ?? "", difficulty: "Medium" as Difficulty, marks: q.marks, negative: q.negative,
      bloom: "Understand", tags: [], createdBy: "", createdAt: "",
    });
    const v = toAnswerValue(q.answer);
    if (v !== undefined) answers[id] = v;
    timeSpent[id] = q.timeSpentSec;
    perQuestion[id] = { verdict: q.verdict, marks: q.awarded };
  }
  const s = d.summary;
  return {
    submittedAt: d.submittedAt,
    resultVisible: d.resultVisible,
    solutionsVisible: d.solutionsVisible,
    summary: {
      score: s?.score ?? 0, total: s?.total ?? 0, percent: s?.percent ?? 0, correct: s?.correct ?? 0, wrong: s?.wrong ?? 0,
      partial: s?.partial ?? 0, skipped: s?.skipped ?? 0, pending: s?.pending ?? 0,
      sections: (d.sections ?? []).map((x) => ({ ...x, id: sid(x.id), subjectId: sid(x.subjectId) })),
      perQuestion,
      timeTaken: d.timeTakenSec ?? 0,
    },
    rank: d.rank ? { rank: d.rank, of: d.outOf ?? 0, percentile: d.percentile ?? 0 } : null,
    classAvg: d.classAverage ?? 0,
    highest: d.highest ?? 0,
    questionIds: (d.questions ?? []).map((q) => sid(q.questionId)),
    questions,
    answers,
    timeSpent,
  };
}

/** The signed-in student's result for one test; null while loading, "none" when not submitted. */
export function useMyResult(testId: string) {
  const [state, setState] = useState<{ testId: string; result: MyResult | "none" } | null>(null);
  useEffect(() => {
    let live = true;
    get<AttemptResultDto>(`/api/v1/student/tests/${testId}/result`)
      .then((d) => live && setState({ testId, result: toMyResult(d) }))
      .catch(() => live && setState({ testId, result: "none" }));
    return () => {
      live = false;
    };
  }, [testId]);
  return state && state.testId === testId ? state.result : null;
}
