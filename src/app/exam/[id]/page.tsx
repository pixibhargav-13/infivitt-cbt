"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, BookmarkCheck, Calculator as CalcIcon, ChevronLeft, ChevronRight, Clock, Eraser, Info, LayoutGrid, Maximize, Send, X } from "lucide-react";
import { useLookups, useStore } from "@/lib/store";
import { useExamSession } from "@/lib/exam";
import { invalidateMyAnalytics } from "@/lib/student";
import { isAnswered } from "@/lib/scoring";
import type { AnswerValue, QStatus, Question } from "@/lib/types";
import { LogoMark } from "@/components/logo";
import { Calculator } from "@/components/calculator";
import { QTYPES } from "@/components/domain";
import { SymbolKeypad } from "@/components/symbol-keypad";
import { Avatar, Button, Modal, cx } from "@/components/ui";

const STATUS_STYLE: Record<QStatus, string> = {
  notVisited: "bg-white text-slate-500 border-slate-300",
  notAnswered: "bg-rose-500 text-white border-rose-500",
  answered: "bg-emerald-500 text-white border-emerald-500",
  marked: "bg-violet-600 text-white border-violet-600",
  answeredMarked: "bg-violet-600 text-white border-violet-600",
};
const STATUS_LABEL: Record<QStatus, string> = {
  answered: "Answered",
  notAnswered: "Not answered",
  notVisited: "Not visited",
  marked: "Marked for review",
  answeredMarked: "Answered & marked",
};

const pad = (n: number) => String(n).padStart(2, "0");

export default function ExamScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useStore((s) => s.session);
  const test = useStore((s) => s.tests.find((t) => t.id === id));
  const { student: studentMap, className } = useLookups();
  const student = session.userId ? studentMap.get(session.userId) : undefined;
  // Paper, answers and clock come from the server session; the store only supplies the test's details.
  const exam = useExamSession(id);
  const { attempt, sections, questions: question, deadline, patch, tabSwitch } = exam;

  const [secIdx, setSecIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState(false);
  const [instructions, setInstructions] = useState(false);
  const [calc, setCalc] = useState(false);
  const [palette, setPalette] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [fs, setFs] = useState(() => !!document.fullscreenElement);
  const enteredAt = useRef(0);
  const submitting = useRef(false);

  // guard
  useEffect(() => {
    if (session.role !== "student") router.replace("/");
  }, [session.role, router]);

  const sec = sections[secIdx];
  const qid = sec?.questionIds[qIdx];
  const q = qid ? question.get(qid) : undefined;

  const left = Math.max(0, Math.floor((deadline - now) / 1000));

  const leaveExam = useCallback(
    (reason?: string) => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      // The student's test list and analytics change with this submission.
      invalidateMyAnalytics();
      useStore.getState().refresh("tests").catch(() => undefined);
      router.replace(`/student/results/${id}${reason ? `?auto=${encodeURIComponent(reason)}` : ""}`);
    },
    [router, id],
  );

  const submit = useCallback(
    async (reason?: string) => {
      if (submitting.current) return;
      submitting.current = true;
      // Count the time on the question being viewed, then submit with any unsaved answers.
      if (qid) {
        const spent = Math.round((Date.now() - enteredAt.current) / 1000);
        patch((a) => ({ ...a, timeSpent: { ...a.timeSpent, [qid]: (a.timeSpent[qid] ?? 0) + spent } }));
      }
      const ok = await exam.submit(reason);
      if (!ok) {
        submitting.current = false;
        return;
      }
      leaveExam(reason);
    },
    [patch, qid, exam, leaveExam],
  );

  // ticking clock + auto submit
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (attempt && !exam.submitted && deadline && left === 0) submit("Time is up");
  }, [left, deadline, attempt, exam.submitted, submit]);

  // closed by the server (deadline, tab-switch limit, or already submitted) → go to results
  useEffect(() => {
    if (exam.submitted && !submitting.current) {
      submitting.current = true;
      leaveExam(exam.submitted.reason);
    }
  }, [exam.submitted, leaveExam]);

  // mark as visited
  useEffect(() => {
    if (!qid) return;
    enteredAt.current = Date.now();
    patch((a) => (a.status[qid] === "notVisited" ? { ...a, status: { ...a.status, [qid]: "notAnswered" } } : a));
  }, [qid, patch]);

  // proctoring: tab switches & full screen
  useEffect(() => {
    if (!test) return;
    const onVis = () => {
      if (document.visibilityState !== "hidden" || submitting.current) return;
      // The server counts the switch and closes the attempt when the limit is reached.
      tabSwitch().then((res) => {
        if (!res || res.submitted || res.tabSwitchLimit <= 0) return;
        setWarning(`You left the exam window (${res.tabSwitches}/${res.tabSwitchLimit}). The test will be submitted automatically if this happens again.`);
      });
    };
    const onFs = () => setFs(!!document.fullscreenElement);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [test, tabSwitch]);

  // The server refused to start or resume (not open yet, closed, already submitted…).
  if (exam.error) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-lg font-bold">{exam.error}</p>
          <Button className="mt-4" href="/student/exams">Back to My Exams</Button>
        </div>
      </div>
    );
  }
  if (!test || !attempt || !sec || !q || !student) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">Preparing your exam…</div>;
  }

  const answer = attempt.answers[qid];
  const status = attempt.status;
  const flat = sections.flatMap((s, si) => s.questionIds.map((id, qi) => ({ id, si, qi })));
  const pos = flat.findIndex((x) => x.si === secIdx && x.qi === qIdx);

  const setAnswer = (v: AnswerValue | undefined) =>
    patch((a) => {
      const answers = { ...a.answers };
      if (v === undefined || !isAnswered(v)) delete answers[qid];
      else answers[qid] = v;
      return { ...a, answers };
    });

  const leave = (mark: "save" | "review") =>
    patch((a) => {
      const has = isAnswered(a.answers[qid]);
      const spent = Math.round((Date.now() - enteredAt.current) / 1000);
      const next: QStatus = mark === "review" ? (has ? "answeredMarked" : "marked") : has ? "answered" : "notAnswered";
      return { ...a, status: { ...a.status, [qid]: next }, timeSpent: { ...a.timeSpent, [qid]: (a.timeSpent[qid] ?? 0) + spent } };
    });

  const goto = (si: number, qi: number) => {
    // keep a "marked" status when just navigating away
    const cur = status[qid];
    if (cur !== "marked" && cur !== "answeredMarked") leave("save");
    else patch((a) => ({ ...a, timeSpent: { ...a.timeSpent, [qid]: (a.timeSpent[qid] ?? 0) + Math.round((Date.now() - enteredAt.current) / 1000) } }));
    setSecIdx(si);
    setQIdx(qi);
    setPalette(false);
  };
  const next = () => {
    const n = flat[pos + 1];
    if (n) {
      setSecIdx(n.si);
      setQIdx(n.qi);
    } else setConfirm(true);
  };

  const counts = (ids: string[]) => {
    const c: Record<QStatus, number> = { answered: 0, notAnswered: 0, notVisited: 0, marked: 0, answeredMarked: 0 };
    ids.forEach((i) => c[status[i] ?? "notVisited"]++);
    return c;
  };
  const secCounts = counts(sec.questionIds);
  const allCounts = counts(flat.map((x) => x.id));
  const urgent = left < 300;

  // Options and the MATCH right column arrive already shuffled for this attempt; MATCH answers
  // refer to positions in the right column as shown.
  const opts = q.options;
  const rightCol = (q.matchRight ?? []).map((text, i) => ({ text, i }));

  return (
    <div className="flex h-screen flex-col bg-[#eef3fa] select-none">
      {/* top bar */}
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-line bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50"><LogoMark className="h-7 w-7" /></span>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[15px] font-extrabold text-ink">{test.title}</div>
            <div className="truncate text-xs text-muted">Infivitt CBT · {className(test.classId)}</div>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {!fs && test.settings.fullscreen && (
            <button onClick={() => document.documentElement.requestFullscreen().catch(() => {})} className="hidden items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 md:flex">
              <Maximize className="h-3.5 w-3.5" /> Return to full screen
            </button>
          )}
          <div className={cx("flex items-center gap-2 rounded-xl px-3.5 py-2 font-mono text-lg font-bold tabular-nums transition", urgent ? "animate-pulse bg-red-600 text-white" : "bg-brand-700 text-white")}>
            <Clock className="h-4.5 w-4.5" />
            {pad(Math.floor(left / 3600))}:{pad(Math.floor((left % 3600) / 60))}:{pad(left % 60)}
          </div>
          <div className="hidden items-center gap-2.5 border-l border-line pl-3 sm:flex">
            <Avatar name={student.name} tone="cyan" />
            <div className="leading-tight">
              <div className="text-[13px] font-bold">{student.name}</div>
              <div className="text-[11px] text-muted">Roll {student.rollNo}</div>
            </div>
          </div>
        </div>
      </header>

      {/* section tabs */}
      <div className="thin-scroll flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-white px-4 py-2 sm:px-6">
        {sections.map((s, i) => {
          const c = counts(s.questionIds);
          return (
            <button key={s.id} onClick={() => goto(i, 0)} className={cx("flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-[13px] font-semibold transition", i === secIdx ? "border-brand-600 bg-brand-600 text-white shadow-md shadow-brand-600/20" : "border-line bg-white text-slate-600 hover:border-brand-300")}>
              {s.title}
              <span className={cx("rounded-full px-2 text-[11px]", i === secIdx ? "bg-white/20" : "bg-slate-100")}>{c.answered + c.answeredMarked}/{s.questionIds.length}</span>
            </button>
          );
        })}
        <div className="ml-auto flex shrink-0 gap-1">
          {test.settings.calculator && <button onClick={() => setCalc(!calc)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:bg-slate-100"><CalcIcon className="h-4 w-4" /> Calculator</button>}
          <button onClick={() => setInstructions(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:bg-slate-100"><Info className="h-4 w-4" /> Instructions</button>
          <button onClick={() => setPalette(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 lg:hidden"><LayoutGrid className="h-4 w-4" /> Questions</button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* question */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="thin-scroll flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-brand-600 px-3 py-1 text-sm font-bold text-white">Q {qIdx + 1}</span>
                <span className="text-sm font-semibold text-muted">of {sec.questionIds.length} · {sec.title}</span>
                <span className="ml-auto rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-600 ring-1 ring-line">{QTYPES[q.type].label}</span>
                <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">+{q.marks}</span>
                {test.settings.negativeMarking && q.negative > 0 && <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-600 ring-1 ring-red-100">−{q.negative}</span>}
              </div>

              <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
                {q.type === "ASSERTION" ? (
                  <div className="space-y-3 text-[16px] leading-relaxed">
                    <p><b className="text-brand-700">Assertion (A):</b> {q.text}</p>
                    <p><b className="text-cyan-brand">Reason (R):</b> {q.reason}</p>
                    <p className="text-sm text-muted">Choose the correct option.</p>
                  </div>
                ) : (
                  <p className="whitespace-pre-line text-[16.5px] font-medium leading-relaxed text-ink">{q.text}</p>
                )}
                {q.type === "MSQ" && <p className="mt-2 text-xs font-semibold text-violet-700">One or more options may be correct.</p>}
              </div>

              <div className="mt-4">
                <AnswerInput q={q} value={answer} onChange={setAnswer} options={opts} rightCol={rightCol} />
              </div>
            </div>
          </div>

          {/* action bar */}
          <div className="shrink-0 border-t border-line bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => { leave("review"); next(); }} className="!border-violet-200 !text-violet-700 hover:!bg-violet-50">
                <BookmarkCheck className="h-4 w-4" /> <span className="hidden sm:inline">Mark for review &</span> Next
              </Button>
              <Button variant="ghost" onClick={() => { setAnswer(undefined); patch((a) => ({ ...a, status: { ...a.status, [qid]: "notAnswered" } })); }}>
                <Eraser className="h-4 w-4" /> <span className="hidden sm:inline">Clear</span>
              </Button>
              <div className="ml-auto flex gap-2">
                <Button variant="secondary" disabled={pos === 0} onClick={() => { const p = flat[pos - 1]; goto(p.si, p.qi); }}><ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous</span></Button>
                <Button onClick={() => { leave("save"); next(); }}>Save & Next <ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </div>
        </main>

        {/* palette */}
        <aside className={cx("w-[310px] shrink-0 flex-col border-l border-line bg-white", palette ? "fixed inset-y-0 right-0 z-40 flex shadow-2xl" : "hidden lg:flex")}>
          <div className="flex items-center justify-between border-b border-line px-4 py-3 lg:hidden">
            <span className="font-bold">Question palette</span>
            <button onClick={() => setPalette(false)} aria-label="Close palette"><X className="h-5 w-5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-line p-4 text-[11.5px]">
            {(["answered", "notAnswered", "notVisited", "marked", "answeredMarked"] as QStatus[]).map((s) => (
              <div key={s} className={cx("flex items-center gap-2", s === "answeredMarked" && "col-span-2")}>
                <span className={cx("relative grid h-6 w-6 place-items-center rounded-md border text-[10px] font-bold", STATUS_STYLE[s])}>
                  {allCounts[s]}
                  {s === "answeredMarked" && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />}
                </span>
                <span className="text-slate-600">{STATUS_LABEL[s]}</span>
              </div>
            ))}
          </div>
          <div className="thin-scroll flex-1 overflow-y-auto p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">{sec.title} · {secCounts.answered + secCounts.answeredMarked}/{sec.questionIds.length} answered</p>
            <div className="grid grid-cols-5 gap-2">
              {sec.questionIds.map((id, i) => {
                const s = status[id] ?? "notVisited";
                return (
                  <button key={id} onClick={() => goto(secIdx, i)} className={cx("relative grid h-10 place-items-center rounded-lg border text-sm font-bold transition hover:scale-105", STATUS_STYLE[s], i === qIdx && "ring-2 ring-brand-500 ring-offset-2")}>
                    {i + 1}
                    {s === "answeredMarked" && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="border-t border-line p-4">
            <Button variant="success" size="lg" className="w-full" onClick={() => setConfirm(true)}><Send className="h-4 w-4" /> Submit test</Button>
          </div>
        </aside>
      </div>

      {calc && <Calculator onClose={() => setCalc(false)} />}

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Submit your test?"
        sub={`Time left ${Math.floor(left / 3600)}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}. You cannot change answers after submitting.`}
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Back to test</Button><Button variant="success" onClick={() => submit()}><Send className="h-4 w-4" /> Yes, submit</Button></>}
      >
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="tbl">
            <thead><tr><th>Section</th><th>Questions</th><th>Answered</th><th>Not answered</th><th>Marked</th><th>Not visited</th></tr></thead>
            <tbody>
              {sections.map((s) => {
                const c = counts(s.questionIds);
                return (
                  <tr key={s.id}>
                    <td className="font-semibold">{s.title}</td>
                    <td>{s.questionIds.length}</td>
                    <td className="font-bold text-emerald-600">{c.answered + c.answeredMarked}</td>
                    <td className="text-rose-600">{c.notAnswered}</td>
                    <td className="text-violet-700">{c.marked + c.answeredMarked}</td>
                    <td className="text-muted">{c.notVisited}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {allCounts.marked + allCounts.notAnswered + allCounts.notVisited > 0 && (
          <p className="mt-3 flex items-center gap-2 text-sm text-amber-700"><AlertTriangle className="h-4 w-4" /> {allCounts.marked + allCounts.notAnswered + allCounts.notVisited} questions are still unanswered.</p>
        )}
      </Modal>

      <Modal open={instructions} onClose={() => setInstructions(false)} title="Instructions">
        <ol className="list-decimal space-y-2 pl-5 text-sm">{test.instructions.split("\n").filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}</ol>
      </Modal>

      <Modal open={!!warning} onClose={() => setWarning(null)} title="Warning" size="sm" footer={<Button onClick={() => { setWarning(null); if (test.settings.fullscreen) document.documentElement.requestFullscreen().catch(() => {}); }}>Continue test</Button>}>
        <div className="flex gap-3"><AlertTriangle className="h-6 w-6 shrink-0 text-amber-500" /><p className="text-sm">{warning}</p></div>
      </Modal>
    </div>
  );
}

function AnswerInput({ q, value, onChange, options, rightCol }: { q: Question; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; options?: { id: string; text: string }[]; rightCol: { text: string; i: number }[] }) {
  const picked = Array.isArray(value) ? value : [];
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const insertSymbol = (s: string) => {
    const el = fieldRef.current;
    const cur = typeof value === "string" ? value : "";
    const start = el?.selectionStart ?? cur.length;
    const end = el?.selectionEnd ?? cur.length;
    onChange(cur.slice(0, start) + s + cur.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + s.length, start + s.length);
    });
  };

  if (q.type === "MCQ" || q.type === "MSQ" || q.type === "ASSERTION" || q.type === "TRUE_FALSE") {
    const multi = q.type === "MSQ";
    const list = q.type === "TRUE_FALSE" ? q.options! : options ?? [];
    return (
      <div className={cx("grid gap-3", q.type === "TRUE_FALSE" && "sm:grid-cols-2")}>
        {list.map((o, i) => {
          const on = picked.includes(o.id);
          return (
            <button
              key={o.id}
              onClick={() => onChange(multi ? (on ? picked.filter((x) => x !== o.id) : [...picked, o.id]) : [o.id])}
              className={cx("flex items-center gap-4 rounded-2xl border-2 bg-white p-4 text-left transition", on ? "border-brand-600 bg-brand-50 shadow-md shadow-brand-600/10" : "border-transparent shadow-sm ring-1 ring-line hover:ring-brand-300")}
            >
              <span className={cx("grid h-9 w-9 shrink-0 place-items-center text-sm font-bold transition", multi ? "rounded-lg" : "rounded-full", on ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>
                {q.type === "TRUE_FALSE" ? (o.id === "t" ? "T" : "F") : String.fromCharCode(65 + i)}
              </span>
              <span className="text-[15px] font-medium text-ink">{o.text}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (q.type === "FILL_BLANK" || q.type === "NUMERIC") {
    return (
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-muted">{q.type === "NUMERIC" ? "Enter your numerical answer" : "Type the missing word / value"}</label>
        <input
          ref={(el) => { fieldRef.current = el; }}
          inputMode={q.type === "NUMERIC" ? "decimal" : "text"}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(q.type === "NUMERIC" ? e.target.value.replace(/[^\d.\-]/g, "") : e.target.value)}
          className="h-14 w-full max-w-sm rounded-xl border-2 border-line px-4 text-xl font-bold tracking-wide outline-none focus:border-brand-500"
          placeholder={q.type === "NUMERIC" ? "0" : "Your answer"}
        />
        {q.type === "NUMERIC" && (
          <div className="mt-3 grid max-w-sm grid-cols-6 gap-1.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ".", "−"].map((k) => (
              <button key={k} onClick={() => onChange((typeof value === "string" ? value : "") + (k === "−" ? "-" : k))} className="h-10 rounded-lg bg-slate-100 font-bold hover:bg-slate-200">{k}</button>
            ))}
            <button onClick={() => onChange(typeof value === "string" ? value.slice(0, -1) || undefined : undefined)} className="col-span-6 h-9 rounded-lg bg-slate-100 text-sm font-semibold hover:bg-slate-200">Backspace</button>
          </div>
        )}
        {q.type === "FILL_BLANK" && <SymbolKeypad onInsert={insertSymbol} />}
      </div>
    );
  }

  if (q.type === "MATCH") {
    const map = (value && !Array.isArray(value) && typeof value === "object" ? value : {}) as Record<number, number>;
    return (
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-brand-50 p-3"><p className="mb-1 text-xs font-bold uppercase text-brand-700">Column A</p>{q.pairs!.map((p, i) => <p key={i} className="text-sm">{i + 1}. {p.left}</p>)}</div>
          <div className="rounded-xl bg-sky-50 p-3"><p className="mb-1 text-xs font-bold uppercase text-sky-700">Column B</p>{rightCol.map((r, k) => <p key={k} className="text-sm">{String.fromCharCode(80 + k)}. {r.text}</p>)}</div>
        </div>
        <div className="space-y-2">
          {q.pairs!.map((p, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate text-sm font-semibold">{i + 1}. {p.left}</span>
              <span className="text-muted">→</span>
              <select
                value={map[i] ?? ""}
                onChange={(e) => {
                  const m = { ...map };
                  if (e.target.value === "") delete m[i];
                  else m[i] = Number(e.target.value);
                  onChange(Object.keys(m).length ? m : undefined);
                }}
                className="h-10 flex-1 rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand-400"
              >
                <option value="">Select match…</option>
                {rightCol.map((r, k) => <option key={k} value={r.i}>{String.fromCharCode(80 + k)}. {r.text}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // SHORT / LONG
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <label className="mb-2 block text-sm font-semibold text-muted">Write your answer {q.type === "LONG" ? "(show all steps)" : ""}</label>
      <textarea
        ref={(el) => { fieldRef.current = el; }}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border-2 border-line p-4 text-[15px] leading-7 outline-none focus:border-brand-500"
        rows={q.type === "LONG" ? 10 : 5}
        placeholder="Type here…"
      />
      <SymbolKeypad onInsert={insertSymbol} />
      <p className="mt-1 text-right text-xs text-muted">{typeof value === "string" ? value.trim().split(/\s+/).filter(Boolean).length : 0} words · evaluated by your teacher</p>
    </div>
  );
}
