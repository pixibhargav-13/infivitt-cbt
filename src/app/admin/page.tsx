"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, ClipboardList, GraduationCap, Landmark, Layers, LibraryBig, Plus, UserRound, Users, Radio, CalendarClock } from "lucide-react";
import { testStatus, useLookups, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { questionCount } from "@/lib/scoring";
import { Bars, StatusBadge } from "@/components/domain";
import { Badge, Button, Card, CardHeader, PageHeader, Progress, StatCard, fmtDateTime } from "@/components/ui";

export default function AdminDashboard() {
  const s = useStore();
  const { className, teacher, subject } = useLookups();
  const { reports } = useReports();
  const tests = s.tests.map((t) => ({ t, st: testStatus(t) }));
  const live = tests.filter((x) => x.st === "Live");
  const upcoming = tests.filter((x) => x.st === "Scheduled").sort((a, b) => a.t.startAt.localeCompare(b.t.startAt));
  const completed = tests.filter((x) => x.st === "Completed");

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const perBoard = s.boards.map((b) => {
    const cls = s.classes.filter((c) => c.boardId === b.id).map((c) => c.id);
    return { b, classes: cls.length, students: s.students.filter((x) => cls.includes(x.classId)).length };
  });
  const maxStudents = Math.max(1, ...perBoard.map((p) => p.students));

  const qBySubject = s.subjects
    .map((sub) => ({ sub, n: s.questions.filter((q) => q.subjectId === sub.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 6);

  const activity = [
    ...s.questions.slice(0, 40).map((q) => ({ at: q.createdAt, text: `${teacher.get(q.createdBy)?.name ?? "A teacher"} added a ${subject.get(q.subjectId)?.name} question`, icon: BookOpen })),
    ...s.tests.map((t) => ({ at: t.createdAt, text: `${teacher.get(t.createdBy)?.name ?? "A teacher"} created “${t.title}”`, icon: ClipboardList })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Dashboard overview"
        sub={`Welcome back, Dr. Meera · ${today}`}
        actions={
          <>
            <Button variant="secondary" href="/admin/students"><Users className="h-4 w-4" /> Add students</Button>
            <Button href="/admin/classes"><Plus className="h-4 w-4" /> New class</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total students" value={s.students.length} icon={<GraduationCap className="h-5 w-5" />} foot={`${s.students.filter((x) => x.status === "Active").length} active across ${s.classes.length} classes`} />
        <StatCard label="Teachers" value={s.teachers.length} tone="cyan" icon={<UserRound className="h-5 w-5" />} foot={`${s.teachers.filter((t) => t.status === "On Leave").length} on leave today`} />
        <StatCard label="Questions in bank" value={s.questions.length} tone="violet" icon={<BookOpen className="h-5 w-5" />} foot={`${s.subjects.length} subjects · ${s.subjects.reduce((a, b) => a + b.chapters.length, 0)} chapters`} />
        <StatCard label="Exams this semester" value={s.tests.length} tone="green" icon={<ClipboardList className="h-5 w-5" />} foot={`${live.length} live · ${upcoming.length} upcoming · ${completed.length} completed`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Live & upcoming exams" sub="Across all boards and classes" action={<Button variant="ghost" size="sm" href="/admin/exams">View all <ArrowRight className="h-3.5 w-3.5" /></Button>} />
          <div className="divide-y divide-line">
            {[...live, ...upcoming].slice(0, 5).map(({ t, st }) => {
              const r = reports.get(t.id)!;
              return (
                <Link key={t.id} href={`/admin/exams/${t.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/70">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${st === "Live" ? "bg-emerald-50 text-emerald-600" : "bg-brand-50 text-brand-600"}`}>
                    {st === "Live" ? <Radio className="h-5 w-5" /> : <CalendarClock className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{t.title}</p>
                    <p className="text-xs text-muted">{className(t.classId)} · Sec {t.sectionsFor.join(", ")} · {questionCount(t)} Qs · {t.durationMin} min</p>
                  </div>
                  <div className="hidden text-right text-xs text-muted sm:block">
                    <div>{fmtDateTime(t.startAt)}</div>
                    {st === "Live" && <div className="font-semibold text-emerald-700">{r.appeared}/{r.eligible} submitted</div>}
                  </div>
                  <StatusBadge s={st} />
                </Link>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Quick actions" />
          <div className="grid grid-cols-2 gap-3 p-5">
            {[
              { href: "/admin/boards", label: "Add board", icon: Landmark },
              { href: "/admin/classes", label: "Add class", icon: Layers },
              { href: "/admin/subjects", label: "Edit syllabus", icon: LibraryBig },
              { href: "/admin/teachers", label: "Add teacher", icon: UserRound },
              { href: "/admin/students", label: "Import students", icon: Users },
              { href: "/admin/results", label: "Result reports", icon: ClipboardList },
            ].map((a) => (
              <Link key={a.href + a.label} href={a.href} className="group rounded-xl border border-line p-3.5 transition hover:border-brand-300 hover:bg-brand-50/50">
                <a.icon className="h-5 w-5 text-brand-600" />
                <p className="mt-2 text-[13px] font-semibold text-ink">{a.label}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Students by board" />
          <div className="space-y-4 p-5">
            {perBoard.map(({ b, classes, students }) => (
              <div key={b.id}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: b.color }} />{b.code}</span>
                  <span className="text-muted">{students} students · {classes} classes</span>
                </div>
                <Progress value={(students / maxStudents) * 100} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Question bank by subject" sub="Top subjects" />
          <div className="p-5">
            <Bars data={qBySubject.map((x) => ({ label: `${x.sub.name.split(" ")[0]} ${className(x.sub.classId).split(" ")[1]}`, value: x.n, color: x.sub.color }))} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent activity" />
          <div className="space-y-3.5 p-5">
            {activity.map((a, i) => (
              <div key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><a.icon className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="text-[13px] leading-snug text-ink">{a.text}</p>
                  <p className="text-[11px] text-muted">{fmtDateTime(a.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Completed exam results" action={<Button variant="ghost" size="sm" href="/admin/results">Reports <ArrowRight className="h-3.5 w-3.5" /></Button>} />
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Exam</th><th>Class</th><th>Appeared</th><th>Average</th><th>Highest</th><th>Pass rate</th></tr></thead>
            <tbody>
              {completed.map(({ t }) => {
                const r = reports.get(t.id)!;
                return (
                  <tr key={t.id}>
                    <td><Link href={`/admin/exams/${t.id}`} className="font-semibold text-ink hover:text-brand-700">{t.title}</Link><div className="text-xs text-muted">{t.type}</div></td>
                    <td>{className(t.classId)}</td>
                    <td>{r.appeared}/{r.eligible}</td>
                    <td><Badge tone="blue">{r.avg}%</Badge></td>
                    <td>{r.highest}%</td>
                    <td><div className="flex items-center gap-2"><Progress value={r.passRate} className="w-24" color="bg-emerald-500" /><span className="text-xs">{r.passRate}%</span></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
