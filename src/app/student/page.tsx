"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, Clock, Flame, PlayCircle, Target, Trophy, TrendingUp } from "lucide-react";
import { testStatus, useCurrentUser, useLookups, useStore } from "@/lib/store";
import { useMyAnalytics } from "@/lib/student";
import { grade, questionCount } from "@/lib/scoring";
import { Trend } from "@/components/domain";
import { Badge, Button, Card, CardHeader, EmptyState, Progress, Ring, StatCard, fmtDateTime } from "@/components/ui";

export default function StudentDashboard() {
  const { student } = useCurrentUser();
  const tests = useStore((s) => s.tests);
  const attempts = useStore((s) => s.attempts);
  const { className } = useLookups();
  const an = useMyAnalytics();
  if (!student) return null;

  const mine = tests.filter((t) => t.status !== "Draft" && t.classId === student.classId && t.sectionsFor.includes(student.section));
  const att = (id: string) => attempts.find((a) => a.testId === id && a.studentId === student.id);
  const live = mine.filter((t) => testStatus(t) === "Live" && !att(t.id)?.submittedAt);
  const upcoming = mine.filter((t) => testStatus(t) === "Scheduled").sort((a, b) => a.startAt.localeCompare(b.startAt));
  const avg = an.trend.length ? Math.round(an.trend.reduce((a, b) => a + b.value, 0) / an.trend.length) : 0;
  const last = an.trend[an.trend.length - 1];
  const lastRank = last?.rank ? { rank: last.rank, of: last.of ?? 0, percentile: last.percentile ?? 0 } : null;
  const weak = [...an.chapters].filter((c) => c.n >= 1).sort((a, b) => a.pct - b.pct).slice(0, 4);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-cyan-brand">Hi {student.name.split(" ")[0]} 👋</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Ready for today&apos;s challenge?</h1>
          <p className="mt-1 text-sm text-muted">{className(student.classId)} · Section {student.section} · Roll {student.rollNo}</p>
        </div>
      </div>

      {live.length > 0 ? (
        live.map((t) => (
          <div key={t.id} className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 via-brand-700 to-brand-900 p-6 text-white sm:p-8">
            <div className="bg-grid absolute inset-0 opacity-50" />
            <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-cyan-brand/40 blur-3xl" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> LIVE NOW
                </span>
                <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t.title}</h2>
                <p className="mt-1 text-sm text-brand-100">{t.sections.map((s) => s.title).join(" · ")}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-brand-100">
                  <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{t.durationMin} minutes</span>
                  <span className="flex items-center gap-1.5"><Target className="h-4 w-4" />{questionCount(t)} questions</span>
                  <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4" />Closes {fmtDateTime(t.endAt)}</span>
                </div>
              </div>
              <Button size="lg" href={`/student/exams/${t.id}`} className="!bg-white !text-brand-700 hover:!bg-sky-50"><PlayCircle className="h-5 w-5" /> {att(t.id) ? "Resume exam" : "Start exam"}</Button>
            </div>
          </div>
        ))
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Exams written" value={an.trend.length} icon={<Trophy className="h-5 w-5" />} foot={`${upcoming.length} upcoming`} />
        <StatCard label="Average score" value={`${avg}%`} tone="cyan" icon={<TrendingUp className="h-5 w-5" />} foot={`Grade ${grade(avg).grade}`} />
        <StatCard label="Last rank" value={lastRank ? `#${lastRank.rank}` : "—"} tone="violet" icon={<Flame className="h-5 w-5" />} foot={lastRank ? `of ${lastRank.of} · ${lastRank.percentile} percentile` : "No ranked exam yet"} />
        <StatCard label="Avg. time / question" value={`${an.avgTime}s`} tone="green" icon={<Clock className="h-5 w-5" />} foot="Across all exams" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Score trend" sub="Your percentage across exams" action={<Button variant="ghost" size="sm" href="/student/performance">Analytics <ArrowRight className="h-3.5 w-3.5" /></Button>} />
          <div className="p-5">{an.trend.length ? <Trend points={an.trend} /> : <EmptyState icon={<TrendingUp className="h-6 w-6" />} title="Your trend appears after your first exam" />}</div>
        </Card>
        <Card>
          <CardHeader title="Upcoming exams" />
          <div className="divide-y divide-line">
            {upcoming.length === 0 && <p className="p-5 text-sm text-muted">Nothing scheduled.</p>}
            {upcoming.slice(0, 4).map((t) => (
              <Link key={t.id} href={`/student/exams/${t.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-center leading-none text-brand-700">
                  <div><div className="text-lg font-extrabold">{new Date(t.startAt).getDate()}</div><div className="text-[10px] font-bold uppercase">{new Date(t.startAt).toLocaleString("en-IN", { month: "short" })}</div></div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{t.title}</p>
                  <p className="text-xs text-muted">{new Date(t.startAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · {t.durationMin} min</p>
                </div>
                <Badge tone="blue">{t.type}</Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Overall" />
          <div className="flex flex-col items-center p-6">
            <Ring value={avg} size={150} stroke={14} color="#0047BA">
              <div><div className="text-3xl font-extrabold">{avg}%</div><div className="text-xs text-muted">average</div></div>
            </Ring>
          </div>
        </Card>
        <Card>
          <CardHeader title="Subject strength" />
          <div className="space-y-4 p-5">
            {an.subjects.map((s) => (
              <div key={s.subject!.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{s.subject!.name}</span><span className="text-muted">{s.pct}%</span></div>
                <Progress value={s.pct} color={s.pct >= 75 ? "bg-emerald-500" : s.pct >= 50 ? "bg-brand-600" : "bg-amber-500"} />
              </div>
            ))}
            {an.subjects.length === 0 && <p className="text-sm text-muted">No data yet.</p>}
          </div>
        </Card>
        <Card>
          <CardHeader title="Focus areas" sub="Chapters with the lowest accuracy" />
          <WeakList weak={weak} />
        </Card>
      </div>
    </>
  );
}

function WeakList({ weak }: { weak: { id: string; pct: number; n: number }[] }) {
  const { chapter } = useLookups();
  if (!weak.length) return <p className="p-5 text-sm text-muted">No data yet.</p>;
  return (
    <div className="divide-y divide-line">
      {weak.map((w) => (
        <div key={w.id} className="flex items-center gap-3 px-5 py-3">
          <span className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-bold ${w.pct < 40 ? "bg-red-50 text-red-600" : w.pct < 70 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{w.pct}%</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{chapter.get(w.id)?.name}</p><p className="text-xs text-muted">{w.n} questions attempted</p></div>
        </div>
      ))}
    </div>
  );
}
