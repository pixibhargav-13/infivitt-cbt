"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardCheck, ClipboardList, FilePlus2, FileSpreadsheet, PenLine, Radio, Target } from "lucide-react";
import { testStatus, useCurrentUser, useLookups, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { questionCount } from "@/lib/scoring";
import { DiffBadge, StatusBadge, TypeBadge } from "@/components/domain";
import { Button, Card, CardHeader, StatCard, fmtDateTime } from "@/components/ui";

export default function TeacherDashboard() {
  const { teacher } = useCurrentUser();
  const questions = useStore((s) => s.questions);
  const tests = useStore((s) => s.tests);
  const { subject, className } = useLookups();
  const { reports } = useReports();
  if (!teacher) return null;

  const myQ = questions.filter((q) => teacher.subjectIds.includes(q.subjectId));
  const myTests = tests.filter((t) => t.createdBy === teacher.id).map((t) => ({ t, st: testStatus(t) }));
  const pending = myTests.reduce((a, { t }) => a + reports.get(t.id)!.pendingEval, 0);
  const done = myTests.filter((x) => x.st === "Completed" || x.st === "Live");
  const avg = done.length ? Math.round(done.reduce((a, { t }) => a + reports.get(t.id)!.avg, 0) / done.length) : 0;
  const hour = new Date().getHours();

  return (
    <>
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-50" />
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-cyan-brand/30 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-sky-brand">Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"},</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{teacher.name}</h1>
            <p className="mt-2 max-w-xl text-sm text-brand-100">
              {teacher.subjectIds.map((id) => `${subject.get(id)?.name} (${className(subject.get(id)?.classId ?? "").split(" · ")[0]})`).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href="/teacher/questions/new" className="!bg-white !text-brand-700 hover:!bg-brand-50"><PenLine className="h-4 w-4" /> Add question</Button>
            <Button href="/teacher/tests/new" className="!bg-cyan-brand hover:!bg-sky-600"><FilePlus2 className="h-4 w-4" /> Create test</Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Questions in my subjects" value={myQ.length} icon={<BookOpen className="h-5 w-5" />} foot={`${questions.filter((q) => q.createdBy === teacher.id).length} written by you`} />
        <StatCard label="My test papers" value={myTests.length} tone="cyan" icon={<ClipboardList className="h-5 w-5" />} foot={`${myTests.filter((x) => x.st === "Draft").length} drafts · ${myTests.filter((x) => x.st === "Scheduled").length} scheduled`} />
        <StatCard label="Answers to evaluate" value={pending} tone="amber" icon={<ClipboardCheck className="h-5 w-5" />} foot={<Link href="/teacher/evaluate" className="font-semibold text-brand-600">Open evaluation →</Link>} />
        <StatCard label="Average class score" value={`${avg}%`} tone="green" icon={<Target className="h-5 w-5" />} foot="Across your conducted tests" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="My tests" action={<Button variant="ghost" size="sm" href="/teacher/tests">All tests <ArrowRight className="h-3.5 w-3.5" /></Button>} />
          <div className="divide-y divide-line">
            {myTests.sort((a, b) => b.t.startAt.localeCompare(a.t.startAt)).slice(0, 6).map(({ t, st }) => {
              const r = reports.get(t.id)!;
              return (
                <Link key={t.id} href={`/teacher/tests/${t.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/70">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${st === "Live" ? "bg-emerald-50 text-emerald-600" : "bg-brand-50 text-brand-600"}`}>
                    {st === "Live" ? <Radio className="h-5 w-5" /> : <ClipboardList className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{t.title}</p>
                    <p className="text-xs text-muted">{className(t.classId)} · {questionCount(t)} Qs · {fmtDateTime(t.startAt)}</p>
                  </div>
                  {(st === "Live" || st === "Completed") && <span className="hidden text-xs text-muted sm:block">{r.appeared}/{r.eligible} · avg {r.avg}%</span>}
                  <StatusBadge s={st} />
                </Link>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Shortcuts" />
          <div className="space-y-2 p-4">
            {[
              { href: "/teacher/questions/bulk", icon: FileSpreadsheet, t: "Bulk upload questions", d: "Import a full chapter from Excel / CSV" },
              { href: "/teacher/questions", icon: BookOpen, t: "Browse question bank", d: "Filter by chapter, type & difficulty" },
              { href: "/teacher/tests/new", icon: FilePlus2, t: "Auto-generate a paper", d: "Pick chapters, let the blueprint fill it" },
              { href: "/teacher/evaluate", icon: ClipboardCheck, t: "Evaluate written answers", d: `${pending} answers waiting` },
            ].map((a) => (
              <Link key={a.href + a.t} href={a.href} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-brand-50/60">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><a.icon className="h-5 w-5" /></span>
                <span><span className="block text-sm font-semibold">{a.t}</span><span className="block text-xs text-muted">{a.d}</span></span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Recently added questions" action={<Button variant="ghost" size="sm" href="/teacher/questions">Question bank <ArrowRight className="h-3.5 w-3.5" /></Button>} />
        <div className="divide-y divide-line">
          {[...myQ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((q) => (
            <Link key={q.id} href={`/teacher/questions/${q.id}/edit`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50/70">
              <TypeBadge t={q.type} />
              <p className="min-w-0 flex-1 truncate text-sm">{q.text}</p>
              <span className="hidden text-xs text-muted md:block">{subject.get(q.subjectId)?.name} · {className(subject.get(q.subjectId)?.classId ?? "").split(" · ")[0]}</span>
              <DiffBadge d={q.difficulty} />
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
