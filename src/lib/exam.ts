"use client";

/**
 * Live exam session against the server.
 *
 * The paper comes from POST /tests/{id}/attempts (start or resume) with no answer key in it,
 * already in this student's shuffled order. Answers are kept locally for instant UI and autosaved:
 * only the questions that changed, at most every couple of seconds, and immediately when the page
 * is hidden or closed. The server owns the deadline and the submission.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, errorMessage, post, put } from "./api";
import { sid, toAnswerValue, toPayload, type AnswerPayload } from "./adapters";
import type { Attempt, Option, Question, QuestionType, QStatus, TestSection, TestSettings } from "./types";
import { toast } from "@/components/toast";

interface PaperQuestionDto {
  id: number; number: number; type: QuestionType; text: string; reason?: string; options?: Option[];
  matchLeft?: string[]; matchRight?: string[]; marks: number; negative: number;
}
interface ExamSessionDto {
  attemptId: number; testId: number; startedAt: string; deadlineAt: string; serverTime: string; remainingSeconds: number;
  tabSwitches: number; settings: TestSettings; submitted: boolean; submittedAt?: string;
  sections: { id: number; title: string; subjectId: number; questions: PaperQuestionDto[] }[];
  answers: { questionId: number; answer?: AnswerPayload; status: QStatus; timeSpentSec: number }[];
}

/** A paper question in the frontend's Question shape, plus the shuffled right column for MATCH. */
export type PaperQuestion = Question & { matchRight?: string[] };

const SAVE_DELAY_MS = 2000;

export function useExamSession(testId: string) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [sections, setSections] = useState<TestSection[]>([]);
  const [questions, setQuestions] = useState<Map<string, PaperQuestion>>(new Map());
  const [deadline, setDeadline] = useState(0);
  const [submitted, setSubmitted] = useState<{ reason?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const current = useRef<Attempt | null>(null);
  const sent = useRef<Record<string, number>>({}); // time spent already reported, per question
  const dirty = useRef<Set<string>>(new Set());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<Promise<void> | null>(null);
  const closed = useRef(false);
  const retry = useRef<() => void>(() => undefined);

  // ---- start / resume ----
  useEffect(() => {
    let live = true;
    post<ExamSessionDto>(`/api/v1/tests/${testId}/attempts`)
      .then((d) => {
        if (!live) return;
        const offset = Date.parse(d.serverTime) - Date.now();
        const a: Attempt = {
          id: sid(d.attemptId), testId, studentId: "", answers: {}, status: {}, timeSpent: {}, startedAt: d.startedAt,
          tabSwitches: d.tabSwitches, manualMarks: {}, ...(d.submittedAt ? { submittedAt: d.submittedAt } : {}),
        };
        for (const r of d.answers) {
          const q = sid(r.questionId);
          const v = toAnswerValue(r.answer);
          if (v !== undefined) a.answers[q] = v;
          a.status[q] = r.status;
          a.timeSpent[q] = r.timeSpentSec;
          sent.current[q] = r.timeSpentSec;
        }
        const qmap = new Map<string, PaperQuestion>();
        const secs: TestSection[] = d.sections.map((s) => {
          s.questions.forEach((q) => {
            qmap.set(sid(q.id), {
              id: sid(q.id), subjectId: sid(s.subjectId), chapterId: "", topic: "", type: q.type, text: q.text,
              ...(q.reason ? { reason: q.reason } : {}),
              ...(q.options?.length ? { options: q.options } : {}),
              ...(q.matchLeft?.length ? { pairs: q.matchLeft.map((left) => ({ left, right: "" })), matchRight: q.matchRight ?? [] } : {}),
              explanation: "", difficulty: "Medium", marks: q.marks, negative: q.negative, bloom: "Understand", tags: [],
              createdBy: "", createdAt: "",
            });
          });
          return { id: sid(s.id), title: s.title, subjectId: sid(s.subjectId), questionIds: s.questions.map((q) => sid(q.id)) };
        });
        current.current = a;
        setQuestions(qmap);
        setSections(secs);
        setAttempt(a);
        // Server deadline translated to this device's clock.
        setDeadline(Date.parse(d.deadlineAt) - offset);
        if (d.submitted) {
          closed.current = true;
          setSubmitted({});
        }
      })
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [testId]);

  // ---- autosave ----
  const buildItems = useCallback(() => {
    const a = current.current;
    if (!a) return [];
    return [...dirty.current].map((qid) => {
      const v = a.answers[qid];
      return {
        questionId: Number(qid),
        ...(v !== undefined ? { answer: toPayload(v) } : { clear: true }),
        status: a.status[qid] ?? "notVisited",
        timeSpentDeltaSec: Math.max(0, (a.timeSpent[qid] ?? 0) - (sent.current[qid] ?? 0)),
      };
    });
  }, []);

  const markSent = useCallback((items: { questionId: number }[], snapshot: Attempt) => {
    for (const it of items) {
      const qid = String(it.questionId);
      sent.current[qid] = snapshot.timeSpent[qid] ?? 0;
      // Changed again while the save was in flight? Then it stays dirty for the next save.
      const now = current.current;
      if (now && now.answers[qid] === snapshot.answers[qid] && now.status[qid] === snapshot.status[qid] && now.timeSpent[qid] === snapshot.timeSpent[qid]) {
        dirty.current.delete(qid);
      }
    }
  }, []);

  const flush = useCallback(
    async (keepalive = false): Promise<void> => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (closed.current || !current.current) return;
      if (inflight.current) await inflight.current;
      const items = buildItems();
      if (!items.length) return;
      const snapshot = current.current;
      const job = put<{ submitted: boolean }>(`/api/v1/attempts/${snapshot.id}/answers`, { items }, { keepalive })
        .then((res) => {
          markSent(items, snapshot);
          if (res.submitted) {
            closed.current = true;
            setSubmitted({ reason: "Time is up" });
          }
        })
        .catch((e) => {
          // Network trouble: keep everything dirty and try again shortly. A rejected answer is dropped.
          if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401) {
            items.forEach((it) => dirty.current.delete(String(it.questionId)));
            toast(e.message, "error");
          } else if (!timer.current) {
            timer.current = setTimeout(() => retry.current(), SAVE_DELAY_MS * 2);
          }
        })
        .finally(() => {
          inflight.current = null;
        });
      inflight.current = job;
      return job;
    },
    [buildItems, markSent],
  );

  useEffect(() => {
    retry.current = () => void flush();
  }, [flush]);

  const patch = useCallback(
    (fn: (a: Attempt) => Attempt) => {
      const prev = current.current;
      if (!prev || closed.current) return;
      const next = fn(prev);
      if (next === prev) return;
      const qids = new Set([...Object.keys(prev.status), ...Object.keys(next.status), ...Object.keys(prev.answers), ...Object.keys(next.answers)]);
      for (const q of qids) {
        if (prev.answers[q] !== next.answers[q] || prev.status[q] !== next.status[q] || prev.timeSpent[q] !== next.timeSpent[q]) dirty.current.add(q);
      }
      current.current = next;
      setAttempt(next);
      if (!timer.current) timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush],
  );

  // Save at once when the student leaves the tab or closes the window.
  useEffect(() => {
    const now = () => void flush(true);
    const onVis = () => document.visibilityState === "hidden" && now();
    window.addEventListener("pagehide", now);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", now);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [flush]);

  // ---- proctoring & submit ----
  const tabSwitch = useCallback(async () => {
    const a = current.current;
    if (!a || closed.current) return null;
    try {
      const res = await post<{ tabSwitches: number; tabSwitchLimit: number; submitted: boolean }>(
        `/api/v1/attempts/${a.id}/proctor-events`, { type: "TAB_SWITCH" },
      );
      const next = { ...a, tabSwitches: res.tabSwitches };
      current.current = next;
      setAttempt(next);
      if (res.submitted) {
        closed.current = true;
        setSubmitted({ reason: "Tab-switch limit reached" });
      }
      return res;
    } catch {
      return null;
    }
  }, []);

  const submit = useCallback(
    async (reason?: string) => {
      const a = current.current;
      if (!a || closed.current) return true;
      if (timer.current) clearTimeout(timer.current);
      if (inflight.current) await inflight.current;
      try {
        await post(`/api/v1/attempts/${a.id}/submit`, { reason, items: buildItems() });
        closed.current = true;
        setSubmitted({ reason });
        return true;
      } catch (e) {
        toast(`Could not submit: ${errorMessage(e)} — try again.`, "error", 8000);
        return false;
      }
    },
    [buildItems],
  );

  return { attempt, sections, questions, deadline, submitted, error, patch, tabSwitch, submit };
}
