"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, FileText, Maximize, MonitorCheck, ShieldAlert } from "lucide-react";
import { testStatus, useLookups, useStore } from "@/lib/store";
import { questionCount, testTotal } from "@/lib/scoring";
import { StatusBadge } from "@/components/domain";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, fmtDateTime } from "@/components/ui";

const LEGEND: { cls: string; label: string; dot?: boolean }[] = [
  { cls: "bg-white border-slate-300 text-slate-500", label: "You have not visited the question yet." },
  { cls: "bg-rose-500 border-rose-500 text-white", label: "You have not answered the question." },
  { cls: "bg-emerald-500 border-emerald-500 text-white", label: "You have answered the question." },
  { cls: "bg-violet-600 border-violet-600 text-white", label: "Marked for review, not answered." },
  { cls: "bg-violet-600 border-violet-600 text-white", label: "Answered and marked for review — it will be evaluated.", dot: true },
];

export default function ExamInstructions() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const test = useStore((s) => s.tests.find((t) => t.id === id));
  const attempt = useStore((s) => s.attempts.find((a) => a.testId === id && a.studentId === s.session.userId));
  const { className, question } = useLookups();
  const [agree, setAgree] = useState(false);

  if (!test) return <Card><EmptyState icon={<FileText className="h-6 w-6" />} title="Exam not found" /></Card>;
  const st = testStatus(test);
  const qmap = question;

  // The exam screen starts (or resumes) the attempt on the server.
  const start = () => {
    if (test.settings.fullscreen) document.documentElement.requestFullscreen?.().catch(() => {});
    router.push(`/exam/${test.id}`);
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Student", href: "/student" }, { label: "My Exams", href: "/student/exams" }, { label: "Instructions" }]}
        title={<span className="flex flex-wrap items-center gap-3">{test.title} <StatusBadge s={st} /></span>}
        sub={`${test.type} · ${className(test.classId)}`}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="General instructions" sub="Please read carefully before you begin" />
            <div className="space-y-5 p-5">
              <ol className="list-decimal space-y-2.5 pl-5 text-[14.5px] leading-relaxed">
                <li>The clock is set on the server. The countdown timer at the top right shows the time remaining. When it reaches zero, the exam ends by itself — you do not need to submit.</li>
                {test.instructions.split("\n").filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
              </ol>
              <div>
                <p className="mb-3 text-sm font-bold">The question palette shows the status of each question:</p>
                <div className="space-y-2.5">
                  {LEGEND.map((l, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <span className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-bold ${l.cls}`}>
                        {i + 1}
                        {l.dot && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />}
                      </span>
                      {l.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Paper pattern" />
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th>Section</th><th>Questions</th><th>Marks</th><th>Question types</th></tr></thead>
                <tbody>
                  {test.sections.map((s) => {
                    const qs = s.questionIds.map((x) => qmap.get(x)).filter(Boolean);
                    return (
                      <tr key={s.id}>
                        <td className="font-semibold">{s.title}</td>
                        <td>{qs.length}</td>
                        <td>{qs.reduce((a, b) => a + (b?.marks ?? 0), 0)}</td>
                        <td className="text-xs text-muted">{[...new Set(qs.map((q) => q!.type.replace("_", " ").toLowerCase()))].join(", ")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="space-y-5 xl:sticky xl:top-22 xl:self-start">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-brand-600 to-brand-900 p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-brand">{test.type}</p>
              <h3 className="mt-1 text-lg font-extrabold">{test.title}</h3>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
              <div className="py-3"><div className="text-xl font-extrabold">{questionCount(test)}</div><div className="text-[11px] text-muted">Questions</div></div>
              <div className="py-3"><div className="text-xl font-extrabold">{testTotal(test, qmap)}</div><div className="text-[11px] text-muted">Marks</div></div>
              <div className="py-3"><div className="text-xl font-extrabold">{test.durationMin}</div><div className="text-[11px] text-muted">Minutes</div></div>
            </div>
            <div className="space-y-2.5 p-5 text-sm">
              <p className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-muted" /> Opens {fmtDateTime(test.startAt)}</p>
              <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted" /> Closes {fmtDateTime(test.endAt)}</p>
              {test.settings.negativeMarking && <p className="flex items-center gap-2 text-red-600"><AlertTriangle className="h-4 w-4" /> Negative marking applies</p>}
              {test.settings.fullscreen && <p className="flex items-center gap-2"><Maximize className="h-4 w-4 text-muted" /> Opens in full screen</p>}
              <p className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-muted" /> Auto-submit after {test.settings.tabSwitchLimit} tab switches</p>
            </div>
            <div className="border-t border-line p-5">
              {attempt?.submittedAt ? (
                <Button className="w-full" href={`/student/results/${test.id}`}><CheckCircle2 className="h-4 w-4" /> View result</Button>
              ) : st === "Live" ? (
                <>
                  <label className="mb-4 flex cursor-pointer items-start gap-2.5 text-[13px] text-ink">
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-600" />
                    I have read the instructions. I will not use any unfair means and I agree to the exam rules.
                  </label>
                  <Button size="lg" className="w-full" disabled={!agree} onClick={start}><MonitorCheck className="h-4 w-4" /> {attempt ? "Resume exam" : "I am ready to begin"}</Button>
                </>
              ) : (
                <div className="text-center">
                  <Badge tone="blue">{st === "Scheduled" ? "Not open yet" : "Window closed"}</Badge>
                  <p className="mt-2 text-xs text-muted">{st === "Scheduled" ? `The start button appears at ${fmtDateTime(test.startAt)}.` : "You did not attempt this exam."}</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
