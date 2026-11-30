"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle2, ClipboardCheck, ChevronRight } from "lucide-react";
import { useCurrentUser, useLookups, useStore } from "@/lib/store";
import { TypeBadge } from "@/components/domain";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Input, PageHeader, Select, Tabs, cx } from "@/components/ui";
import { toast } from "@/components/toast";

interface Item { attemptId: string; testId: string; studentId: string; qid: string }

export default function Evaluate() {
  const params = useSearchParams();
  const { teacher } = useCurrentUser();
  const tests = useStore((s) => s.tests);
  const attempts = useStore((s) => s.attempts);
  const upsert = useStore((s) => s.upsert);
  const { question, student, subject } = useLookups();
  const [testId, setTestId] = useState(params.get("test") ?? "all");
  const [tab, setTab] = useState<"pending" | "done">("pending");
  const [sel, setSel] = useState<Item | null>(null);
  const [marks, setMarks] = useState("");
  const [remark, setRemark] = useState("");

  const myTests = tests.filter((t) => t.sections.some((s) => teacher?.subjectIds.includes(s.subjectId)));

  const items = useMemo(() => {
    const out: (Item & { done: boolean; given?: number })[] = [];
    for (const a of attempts) {
      if (!a.submittedAt) continue;
      const t = myTests.find((x) => x.id === a.testId);
      if (!t || (testId !== "all" && t.id !== testId)) continue;
      for (const sec of t.sections) {
        if (!teacher?.subjectIds.includes(sec.subjectId)) continue;
        for (const qid of sec.questionIds) {
          const q = question.get(qid);
          if (!q || (q.type !== "SHORT" && q.type !== "LONG") || a.answers[qid] === undefined) continue;
          out.push({ attemptId: a.id, testId: t.id, studentId: a.studentId, qid, done: a.manualMarks[qid] !== undefined, given: a.manualMarks[qid] });
        }
      }
    }
    return out;
  }, [attempts, myTests, testId, teacher, question]);

  const shown = items.filter((i) => (tab === "pending" ? !i.done : i.done));
  const current = sel ? items.find((i) => i.attemptId === sel.attemptId && i.qid === sel.qid) : undefined;
  const q = current ? question.get(current.qid) : undefined;
  const attempt = current ? attempts.find((a) => a.id === current.attemptId) : undefined;

  const open = (i: Item & { given?: number }) => {
    setSel(i);
    setMarks(i.given !== undefined ? String(i.given) : "");
    setRemark("");
  };

  const award = () => {
    if (!attempt || !q || !current) return;
    const m = Number(marks);
    if (marks === "" || Number.isNaN(m) || m < 0 || m > q.marks) return toast(`Enter marks between 0 and ${q.marks}`, "error");
    upsert("attempts", { ...attempt, manualMarks: { ...attempt.manualMarks, [current.qid]: m } });
    toast("Marks saved");
    const next = items.find((i) => !i.done && !(i.attemptId === current.attemptId && i.qid === current.qid));
    if (next && tab === "pending") open(next);
    else setSel(null);
  };

  return (
    <>
      <PageHeader
        title="Evaluation"
        sub="Mark short and long written answers. Objective questions are graded automatically."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Evaluation" }]}
        actions={
          <Select value={testId} onChange={(e) => { setTestId(e.target.value); setSel(null); }} className="w-72">
            <option value="all">All my tests</option>
            {myTests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-line p-3">
            <Tabs value={tab} onChange={(v) => { setTab(v); setSel(null); }} tabs={[{ value: "pending", label: "To evaluate", count: items.filter((i) => !i.done).length }, { value: "done", label: "Evaluated", count: items.filter((i) => i.done).length }]} />
          </div>
          <div className="thin-scroll max-h-[640px] divide-y divide-line overflow-y-auto">
            {shown.length === 0 && <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title={tab === "pending" ? "All caught up!" : "Nothing evaluated yet"} sub={tab === "pending" ? "No written answers are waiting for marks." : undefined} />}
            {shown.map((i) => {
              const s = student.get(i.studentId);
              const qq = question.get(i.qid);
              const on = current?.attemptId === i.attemptId && current.qid === i.qid;
              return (
                <button key={i.attemptId + i.qid} onClick={() => open(i)} className={cx("flex w-full items-center gap-3 px-4 py-3 text-left transition", on ? "bg-brand-50" : "hover:bg-slate-50")}>
                  <Avatar name={s?.name ?? "?"} tone="cyan" className="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="truncate text-sm font-semibold">{s?.name}</span><span className="text-[11px] text-muted">{s?.rollNo}</span></div>
                    <p className="truncate text-xs text-muted">{qq?.text}</p>
                  </div>
                  {i.done ? <Badge tone="green">{i.given}/{qq?.marks}</Badge> : <ChevronRight className="h-4 w-4 text-muted" />}
                </button>
              );
            })}
          </div>
        </Card>

        {current && q && attempt ? (
          <div className="space-y-5">
            <Card>
              <CardHeader
                title={student.get(current.studentId)?.name}
                sub={`${tests.find((t) => t.id === current.testId)?.title} · ${subject.get(q.subjectId)?.name}`}
                action={<div className="flex gap-2"><TypeBadge t={q.type} /><Badge tone="gray">Max {q.marks} marks</Badge></div>}
              />
              <div className="space-y-4 p-5">
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Question</p>
                  <p className="font-medium">{q.text}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Student&apos;s answer</p>
                  <div className="whitespace-pre-line rounded-xl border border-line bg-[repeating-linear-gradient(white,white_27px,#e8eef7_28px)] px-4 py-2 font-medium leading-7 text-ink">{String(attempt.answers[current.qid])}</div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-800">Model answer / marking scheme</p>
                  <p className="text-sm text-emerald-950">{q.answerText}</p>
                  {q.explanation && <p className="mt-1 text-xs text-emerald-800">{q.explanation}</p>}
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold">Award marks</p>
                  <div className="flex gap-1.5">
                    {Array.from({ length: q.marks * 2 + 1 }, (_, i) => i / 2).filter((v) => q.marks <= 3 || v % 1 === 0).map((v) => (
                      <button key={v} onClick={() => setMarks(String(v))} className={cx("h-10 min-w-10 rounded-lg border px-2 text-sm font-bold transition", marks === String(v) ? "border-brand-600 bg-brand-600 text-white" : "border-line hover:border-brand-300")}>{v}</button>
                    ))}
                  </div>
                </div>
                <div className="min-w-56 flex-1">
                  <p className="mb-1.5 text-[13px] font-semibold">Remark for student (optional)</p>
                  <Input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="e.g. Correct method, final unit missing" />
                </div>
                <Button size="lg" onClick={award}><ClipboardCheck className="h-4 w-4" /> Save & next</Button>
              </div>
            </Card>
          </div>
        ) : (
          <Card><EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="Select an answer to evaluate" sub="Pick a student response from the list. After saving, the next pending answer opens automatically." /></Card>
        )}
      </div>
    </>
  );
}
