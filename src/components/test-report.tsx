"use client";

import { useState } from "react";
import { BarChart3, CalendarClock, Clock, Download, FileText, Medal, Printer, Settings2, Target, Trophy, Users } from "lucide-react";
import { testStatus, useLookups, useStore } from "@/lib/store";
import { useReports, type ScoredAttempt } from "@/lib/stats";
import { fmtDuration, grade, questionCount } from "@/lib/scoring";
import type { Test } from "@/lib/types";
import { Bars, DiffBadge, QuestionView, StatusBadge, TypeBadge, VerdictIcon } from "./domain";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Modal, PageHeader, Progress, StatCard, Tabs, fmtDateTime } from "./ui";
import { ReviewBanner } from "./review";
import { toast } from "./toast";

export function TestReportView({ test, crumbs, actions }: { test: Test; crumbs: { label: string; href?: string }[]; actions?: React.ReactNode }) {
  const { reports, qmap } = useReports();
  const { className, student, teacher } = useLookups();
  const attempts = useStore((s) => s.attempts);
  const r = reports.get(test.id)!;
  const st = testStatus(test);
  const [tab, setTab] = useState<"rank" | "questions" | "paper" | "settings">(st === "Draft" || st === "Scheduled" ? "paper" : "rank");
  const [view, setView] = useState<ScoredAttempt | null>(null);
  const inProgress = attempts.filter((a) => a.testId === test.id && !a.submittedAt).length;

  const buckets = [0, 20, 40, 60, 80].map((lo) => ({
    label: `${lo}–${lo + 20}%`,
    value: r.scored.filter((s) => s.summary.percent >= lo && (lo === 80 ? s.summary.percent <= 100 : s.summary.percent < lo + 20)).length,
  }));

  const exportCsv = () => {
    const rows = [["Rank", "Roll", "Name", "Section", "Score", "Total", "Percent", "Grade"], ...r.scored.map((s, i) => {
      const stu = student.get(s.attempt.studentId);
      return [i + 1, stu?.rollNo, stu?.name, stu?.section, s.summary.score, s.summary.total, s.summary.percent, grade(s.summary.percent).grade];
    })];
    const blob = new Blob([rows.map((x) => x.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${test.title.replace(/\W+/g, "-")}-results.csv`;
    a.click();
    toast("Result sheet downloaded");
  };

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={<span className="flex flex-wrap items-center gap-3">{test.title} <StatusBadge s={st} /></span>}
        sub={`${test.type} · ${className(test.classId)} · Sections ${test.sectionsFor.join(", ")} · by ${teacher.get(test.createdBy)?.name ?? "—"}`}
        actions={
          <>
            {r.appeared > 0 && <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> Export</Button>}
            <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
            {actions}
          </>
        }
      />
      <ReviewBanner test={test} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Schedule" value={<span className="text-base">{fmtDateTime(test.startAt)}</span>} icon={<CalendarClock className="h-5 w-5" />} foot={`Window closes ${fmtDateTime(test.endAt)}`} />
        <StatCard label="Paper" value={`${questionCount(test)} Qs`} tone="cyan" icon={<FileText className="h-5 w-5" />} foot={`${r.total} marks · ${test.durationMin} minutes`} />
        <StatCard label="Appeared" value={`${r.appeared}/${r.eligible}`} tone="violet" icon={<Users className="h-5 w-5" />} foot={st === "Live" ? `${inProgress} writing right now` : `${Math.max(0, r.eligible - r.appeared)} absent`} />
        <StatCard label="Class average" value={r.appeared ? `${r.avg}%` : "—"} tone="green" icon={<Target className="h-5 w-5" />} foot={r.appeared ? `Highest ${r.highest}% · Pass rate ${r.passRate}%` : "No submissions yet"} />
      </div>

      <Tabs
        className="mb-4 mt-6"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "rank", label: "Leaderboard", count: r.appeared },
          { value: "questions", label: "Question analysis" },
          { value: "paper", label: "Question paper", count: questionCount(test) },
          { value: "settings", label: "Settings" },
        ]}
      />

      {tab === "rank" && (
        r.appeared === 0 ? (
          <Card><EmptyState icon={<Trophy className="h-6 w-6" />} title="No submissions yet" sub={st === "Scheduled" ? "Results appear here once students submit the test." : "Waiting for students to submit."} /></Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Rank</th><th>Student</th><th>Score</th>{test.sections.length > 1 && test.sections.map((s) => <th key={s.id}>{s.title}</th>)}<th>Grade</th><th>Time</th><th /></tr></thead>
                  <tbody>
                    {r.scored.map((s, i) => {
                      const stu = student.get(s.attempt.studentId);
                      const g = grade(s.summary.percent);
                      return (
                        <tr key={s.attempt.id}>
                          <td>{i < 3 ? <Medal className={`h-5 w-5 ${["text-amber-500", "text-slate-400", "text-orange-700"][i]}`} /> : <span className="pl-1 font-semibold text-muted">{i + 1}</span>}</td>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={stu?.name ?? "?"} tone="cyan" className="h-8 w-8" />
                              <div><div className="font-semibold">{stu?.name}</div><div className="text-xs text-muted">{stu?.rollNo} · Sec {stu?.section}</div></div>
                            </div>
                          </td>
                          <td><span className="font-bold">{s.summary.score}</span><span className="text-muted">/{s.summary.total}</span><div className="text-xs text-muted">{s.summary.percent}%</div></td>
                          {test.sections.length > 1 && s.summary.sections.map((x) => <td key={x.id} className="text-[13px]">{x.score}/{x.total}</td>)}
                          <td><span className="rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: g.color }}>{g.grade}</span>{s.summary.pending > 0 && <Badge tone="amber" className="ml-1.5">{s.summary.pending} to check</Badge>}</td>
                          <td className="text-[13px] text-muted">{fmtDuration(s.summary.timeTaken)}</td>
                          <td><Button variant="ghost" size="sm" onClick={() => setView(s)}>Answer sheet</Button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="space-y-6">
              <Card>
                <CardHeader title="Score distribution" />
                <div className="p-5"><Bars data={buckets} color="#009FD9" /></div>
              </Card>
              {test.sections.length > 1 && (
                <Card>
                  <CardHeader title="Section averages" />
                  <div className="space-y-3.5 p-5">
                    {test.sections.map((sec, i) => {
                      const avg = r.scored.reduce((a, s) => a + (s.summary.sections[i].total ? Math.max(0, s.summary.sections[i].score) / s.summary.sections[i].total : 0), 0) / r.scored.length;
                      return (
                        <div key={sec.id}>
                          <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{sec.title}</span><span className="text-muted">{Math.round(avg * 100)}%</span></div>
                          <Progress value={avg * 100} />
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </div>
          </div>
        )
      )}

      {tab === "questions" && (
        <Card className="overflow-hidden">
          {r.appeared === 0 ? <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="Analysis appears after submissions" /> : (
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th>#</th><th>Question</th><th>Type</th><th>Difficulty</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Avg. time</th></tr></thead>
                <tbody>
                  {test.sections.flatMap((s) => s.questionIds).map((id, i) => {
                    const q = qmap.get(id);
                    if (!q) return null;
                    const vs = r.scored.map((s) => s.summary.perQuestion[id]?.verdict);
                    const c = vs.filter((v) => v === "correct" || v === "partial").length;
                    const w = vs.filter((v) => v === "wrong").length;
                    const sk = vs.filter((v) => v === "skipped").length;
                    const pct = Math.round((c / vs.length) * 100);
                    const t = Math.round(r.scored.reduce((a, s) => a + (s.attempt.timeSpent[id] ?? 0), 0) / r.scored.length);
                    return (
                      <tr key={id}>
                        <td className="text-muted">{i + 1}</td>
                        <td className="max-w-md"><p className="line-clamp-2 text-[13px]">{q.text}</p></td>
                        <td><TypeBadge t={q.type} /></td>
                        <td><DiffBadge d={q.difficulty} /></td>
                        <td><div className="flex items-center gap-2"><Progress value={pct} className="w-16" color={pct >= 60 ? "bg-emerald-500" : pct >= 35 ? "bg-amber-500" : "bg-red-500"} /><span className="text-xs font-semibold">{pct}%</span></div></td>
                        <td className="text-red-600">{w}</td>
                        <td className="text-muted">{sk}</td>
                        <td className="text-[13px] text-muted">{t}s</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "paper" && (
        <div className="space-y-5">
          {test.sections.map((sec, si) => (
            <Card key={sec.id}>
              <CardHeader title={`Section ${String.fromCharCode(65 + si)} — ${sec.title}`} sub={`${sec.questionIds.length} questions · ${sec.questionIds.reduce((a, id) => a + (qmap.get(id)?.marks ?? 0), 0)} marks`} />
              <div className="divide-y divide-line">
                {sec.questionIds.map((id, i) => {
                  const q = qmap.get(id);
                  if (!q) return null;
                  return (
                    <div key={id} className="flex gap-4 px-5 py-4">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap gap-2"><TypeBadge t={q.type} /><DiffBadge d={q.difficulty} /><Badge tone="gray">{q.marks} mark{q.marks > 1 ? "s" : ""}{q.negative && test.settings.negativeMarking ? ` · −${q.negative}` : ""}</Badge></div>
                        <QuestionView q={q} compact />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Exam rules" />
            <div className="divide-y divide-line">
              {[
                ["Shuffle question order", test.settings.shuffleQuestions],
                ["Shuffle options", test.settings.shuffleOptions],
                ["Negative marking", test.settings.negativeMarking],
                ["Show result after submit", test.settings.showResult],
                ["Show solutions to students", test.settings.allowSolutions],
                ["Force full-screen", test.settings.fullscreen],
                ["On-screen calculator", test.settings.calculator],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex items-center justify-between px-5 py-3 text-sm"><span>{k}</span><Badge tone={v ? "green" : "gray"}>{v ? "On" : "Off"}</Badge></div>
              ))}
              <div className="flex items-center justify-between px-5 py-3 text-sm"><span>Tab-switch limit before auto-submit</span><Badge tone="blue">{test.settings.tabSwitchLimit}</Badge></div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Instructions shown to students" action={<Settings2 className="h-4 w-4 text-muted" />} />
            <ol className="list-decimal space-y-2 py-4 pl-10 pr-5 text-sm text-ink">
              {test.instructions.split("\n").filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}
            </ol>
          </Card>
        </div>
      )}

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Answer sheet — ${view ? student.get(view.attempt.studentId)?.name : ""}`} sub={view ? `Score ${view.summary.score}/${view.summary.total} · ${view.summary.percent}% · ${fmtDuration(view.summary.timeTaken)}` : ""}>
        {view && (
          <div className="space-y-4">
            {test.sections.flatMap((s) => s.questionIds).map((id, i) => {
              const q = qmap.get(id);
              if (!q) return null;
              const res = view.summary.perQuestion[id];
              const a = view.attempt.answers[id];
              return (
                <div key={id} className="rounded-xl border border-line p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <VerdictIcon v={res?.verdict ?? "skipped"} />
                    <span className="text-sm font-bold">Q{i + 1}</span>
                    <TypeBadge t={q.type} />
                    <span className="ml-auto text-sm font-semibold">{res?.marks ?? 0}/{q.marks}</span>
                  </div>
                  <QuestionView q={q} compact />
                  <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[13px]">
                    <span className="font-semibold">Student answered: </span>
                    {a === undefined ? <span className="text-muted">Not attempted</span> : Array.isArray(a) ? a.map((x) => x.toUpperCase()).join(", ") : typeof a === "string" ? a : Object.entries(a).map(([l, rr]) => `${Number(l) + 1}→${String.fromCharCode(80 + Number(rr))}`).join(", ")}
                  </div>
                </div>
              );
            })}
            <p className="flex items-center gap-1.5 text-xs text-muted"><Clock className="h-3.5 w-3.5" /> Tab switches recorded: {view.attempt.tabSwitches}</p>
          </div>
        )}
      </Modal>
    </>
  );
}
