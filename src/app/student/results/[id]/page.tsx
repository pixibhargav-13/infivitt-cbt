"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Award, CheckCircle2, Clock, Hourglass, Printer, Target, Trophy, XCircle, MinusCircle } from "lucide-react";
import { useCurrentUser, useLookups, useStore } from "@/lib/store";
import { useMyResult } from "@/lib/student";
import { fmtDuration, grade } from "@/lib/scoring";
import { QuestionView, TypeBadge, VerdictIcon } from "@/components/domain";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Progress, Ring, Tabs, fmtDateTime } from "@/components/ui";
import { LogoFull } from "@/components/logo";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const { student } = useCurrentUser();
  const test = useStore((s) => s.tests.find((t) => t.id === id));
  const institute = useStore((s) => s.institute);
  const result = useMyResult(id);
  const { className } = useLookups();
  const [filter, setFilter] = useState<"all" | "correct" | "wrong" | "skipped">("all");

  if (!test || !student) return null;
  if (result === null) return <Card><EmptyState icon={<Hourglass className="h-6 w-6" />} title="Loading your result…" /></Card>;
  if (result === "none" || !result.submittedAt) return <Card><EmptyState icon={<Trophy className="h-6 w-6" />} title="No result yet" sub="You have not submitted this exam." action={<Button href="/student/exams">My Exams</Button>} /></Card>;

  const attempt = { submittedAt: result.submittedAt, answers: result.answers, timeSpent: result.timeSpent };
  const s = result.summary;
  const qmap = result.questions;
  const report = { avg: result.classAvg, highest: result.highest };
  const rank = result.rank;
  const g = grade(s.percent);
  const accuracy = s.correct + s.wrong + s.partial ? Math.round(((s.correct + s.partial * 0.5) / (s.correct + s.wrong + s.partial)) * 100) : 0;
  const auto = params.get("auto");

  if (!result.resultVisible) {
    return <Card><EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title="Submitted successfully" sub="Your teacher will publish the result soon." action={<Button href="/student">Go to dashboard</Button>} /></Card>;
  }

  const ids = result.questionIds;
  const shown = ids.filter((qid) => {
    const v = s.perQuestion[qid]?.verdict;
    return filter === "all" || (filter === "correct" ? v === "correct" || v === "partial" : filter === "wrong" ? v === "wrong" : v === "skipped" || v === "pending");
  });

  return (
    <>
      <div className="no-print">
        <PageHeader
          crumbs={[{ label: "Student", href: "/student" }, { label: "Results", href: "/student/results" }, { label: test.title }]}
          title="Scorecard"
          sub={`${test.title} · submitted ${fmtDateTime(attempt.submittedAt)}`}
          actions={<Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / Save PDF</Button>}
        />
      </div>

      {auto && (
        <div className="no-print mb-5 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" /> Your test was submitted automatically: <b>{auto}</b>.
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="hidden items-center justify-between border-b border-line p-5 print:flex">
          <LogoFull className="h-8 w-auto" />
          <div className="text-right text-sm"><b>{institute.name}</b><br />{institute.city}</div>
        </div>
        <div className="relative grid gap-6 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white md:grid-cols-[auto_1fr_auto] md:items-center sm:p-8">
          <div className="bg-grid absolute inset-0 opacity-40" />
          <div className="relative mx-auto rounded-full bg-white/10 p-2">
            <Ring value={s.percent} size={150} stroke={14} color="#66C6EE">
              <div>
                <div className="text-3xl font-extrabold">{s.percent}%</div>
                <div className="text-xs text-sky-100">{s.score} / {s.total}</div>
              </div>
            </Ring>
          </div>
          <div className="relative">
            <p className="text-sm font-semibold text-sky-brand">{test.type} · {className(test.classId)}</p>
            <h2 className="mt-1 text-2xl font-extrabold">{student.name}</h2>
            <p className="text-sm text-brand-100">Roll {student.rollNo} · Section {student.section}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-lg bg-white px-3 py-1 text-sm font-extrabold" style={{ color: g.color }}>Grade {g.grade}</span>
              {rank && <span className="rounded-lg bg-white/15 px-3 py-1 text-sm font-bold ring-1 ring-white/20">Rank {rank.rank} of {rank.of}</span>}
              {rank && <span className="rounded-lg bg-white/15 px-3 py-1 text-sm font-bold ring-1 ring-white/20">{rank.percentile} percentile</span>}
              {s.pending > 0 && <span className="rounded-lg bg-amber-400/90 px-3 py-1 text-sm font-bold text-amber-950">{s.pending} answers pending evaluation</span>}
            </div>
          </div>
          <div className="relative grid grid-cols-2 gap-2 text-center md:w-60">
            {[
              { l: "Class avg", v: `${report.avg}%` },
              { l: "Topper", v: `${report.highest}%` },
              { l: "Accuracy", v: `${accuracy}%` },
              { l: "Time", v: fmtDuration(s.timeTaken) },
            ].map((x) => (
              <div key={x.l} className="rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/15"><div className="text-lg font-extrabold">{x.v}</div><div className="text-[11px] text-brand-100">{x.l}</div></div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 divide-line border-b border-line sm:grid-cols-5 sm:divide-x">
          {[
            { icon: CheckCircle2, c: "text-emerald-600", l: "Correct", v: s.correct },
            { icon: Target, c: "text-amber-600", l: "Partially correct", v: s.partial },
            { icon: XCircle, c: "text-red-600", l: "Wrong", v: s.wrong },
            { icon: MinusCircle, c: "text-slate-400", l: "Not attempted", v: s.skipped },
            { icon: Hourglass, c: "text-sky-600", l: "Pending check", v: s.pending },
          ].map((x) => (
            <div key={x.l} className="flex items-center gap-3 px-5 py-4">
              <x.icon className={`h-6 w-6 ${x.c}`} />
              <div><div className="text-xl font-extrabold">{x.v}</div><div className="text-xs text-muted">{x.l}</div></div>
            </div>
          ))}
        </div>

        <div className="p-5">
          <h3 className="mb-3 font-bold">Section-wise performance</h3>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Section</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th className="w-1/3">Percentage</th></tr></thead>
              <tbody>
                {s.sections.map((x) => {
                  const p = x.total ? Math.round((Math.max(0, x.score) / x.total) * 100) : 0;
                  return (
                    <tr key={x.id}>
                      <td className="font-semibold">{x.title}</td>
                      <td><b>{x.score}</b><span className="text-muted">/{x.total}</span></td>
                      <td className="text-emerald-600">{x.correct}</td>
                      <td className="text-red-600">{x.wrong}</td>
                      <td className="text-muted">{x.skipped}</td>
                      <td><div className="flex items-center gap-3"><Progress value={p} color={p >= 75 ? "bg-emerald-500" : p >= 50 ? "bg-brand-600" : "bg-amber-500"} /><span className="w-10 text-xs font-bold">{p}%</span></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {test.settings.allowSolutions && !result.solutionsVisible && (
        <p className="no-print mt-6 rounded-2xl border border-line bg-white px-5 py-4 text-sm text-muted">
          Answer review and solutions open after the exam window closes on {fmtDateTime(test.endAt)}.
        </p>
      )}

      {test.settings.allowSolutions && result.solutionsVisible && (
        <Card className="no-print mt-6">
          <CardHeader
            title="Answer review & solutions"
            sub="Compare your answers with the key and read the explanation"
            action={
              <Tabs
                value={filter}
                onChange={setFilter}
                tabs={[
                  { value: "all", label: "All", count: ids.length },
                  { value: "correct", label: "Correct", count: s.correct + s.partial },
                  { value: "wrong", label: "Wrong", count: s.wrong },
                  { value: "skipped", label: "Skipped", count: s.skipped + s.pending },
                ]}
              />
            }
          />
          <div className="divide-y divide-line">
            {shown.map((qid) => {
              const q = qmap.get(qid);
              if (!q) return null;
              const r = s.perQuestion[qid];
              const a = attempt.answers[qid];
              const n = ids.indexOf(qid) + 1;
              return (
                <div key={qid} className="p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <VerdictIcon v={r.verdict} />
                    <span className="font-bold">Question {n}</span>
                    <TypeBadge t={q.type} />
                    <span className="text-xs text-muted">· {attempt.timeSpent[qid] ?? 0}s spent</span>
                    <Badge tone={r.marks > 0 ? "green" : r.marks < 0 ? "red" : "gray"} className="ml-auto">{r.marks > 0 ? "+" : ""}{r.marks} / {q.marks}</Badge>
                  </div>
                  <QuestionView q={q} />
                  <div className={`mt-3 rounded-lg px-3 py-2 text-sm ${r.verdict === "correct" ? "bg-emerald-50 text-emerald-900" : r.verdict === "wrong" ? "bg-red-50 text-red-900" : "bg-slate-50 text-slate-700"}`}>
                    <b>Your answer: </b>
                    {a === undefined ? "Not attempted" : Array.isArray(a) ? a.map((x) => (q.type === "TRUE_FALSE" ? (x === "t" ? "True" : "False") : x.toUpperCase())).join(", ") : typeof a === "string" ? a : Object.entries(a).map(([l, rr]) => `${q.pairs?.[Number(l)]?.left} → ${q.pairs?.[Number(rr)]?.right}`).join("; ")}
                    {r.verdict === "pending" && <span className="ml-2 text-xs font-semibold text-sky-700">(awaiting teacher evaluation)</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted"><Award className="h-3.5 w-3.5" /> Computer-generated scorecard · Infivitt CBT · <Clock className="h-3.5 w-3.5" /> {fmtDateTime(attempt.submittedAt)}</p>
    </>
  );
}
