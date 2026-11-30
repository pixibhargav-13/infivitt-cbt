"use client";

import { Clock, TrendingUp } from "lucide-react";
import { useCurrentUser, useLookups } from "@/lib/store";
import { useMyAnalytics } from "@/lib/student";
import { Bars, Trend } from "@/components/domain";
import { Card, CardHeader, EmptyState, PageHeader, Progress, StatCard, cx } from "@/components/ui";

export default function Performance() {
  const { student } = useCurrentUser();
  const { chapter } = useLookups();
  const an = useMyAnalytics();
  if (!student) return null;

  if (!an.trend.length) {
    return (
      <>
        <PageHeader title="Performance" crumbs={[{ label: "Student", href: "/student" }, { label: "Performance" }]} />
        <Card><EmptyState icon={<TrendingUp className="h-6 w-6" />} title="No exams written yet" sub="Analytics appear after your first submitted exam." /></Card>
      </>
    );
  }

  const best = [...an.trend].sort((a, b) => b.value - a.value)[0];
  const aboveAvg = an.trend.filter((t) => t.value >= t.classAvg).length;
  const grouped = an.subjects.map((s) => ({ s, chapters: an.chapters.filter((c) => c.subjectId === s.subject!.id).sort((a, b) => a.pct - b.pct) }));

  return (
    <>
      <PageHeader title="Performance" sub="Find your strong chapters and the ones that need revision." crumbs={[{ label: "Student", href: "/student" }, { label: "Performance" }]} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Best exam" value={`${best.value}%`} icon={<TrendingUp className="h-5 w-5" />} foot={best.test.title} />
        <StatCard label="Above class average" value={`${aboveAvg}/${an.trend.length}`} tone="green" icon={<TrendingUp className="h-5 w-5" />} foot="Exams where you beat the class average" />
        <StatCard label="Time per question" value={`${an.avgTime}s`} tone="cyan" icon={<Clock className="h-5 w-5" />} foot="Aim for under 60s on 1-mark MCQs" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="You vs class average" />
          <div className="p-5">
            <div className="space-y-4">
              {an.trend.map((t) => (
                <div key={t.test.id}>
                  <p className="mb-1.5 text-sm font-semibold">{t.test.title}</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs"><span className="w-12 text-muted">You</span><Progress value={t.value} /><span className="w-10 text-right font-bold">{t.value}%</span></div>
                    <div className="flex items-center gap-2 text-xs"><span className="w-12 text-muted">Class</span><Progress value={t.classAvg} color="bg-sky-brand" /><span className="w-10 text-right">{t.classAvg}%</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Subject-wise score" />
          <div className="p-5"><Bars data={an.subjects.map((s) => ({ label: s.subject!.name, value: s.pct, color: s.subject!.color }))} max={100} suffix="%" height={200} /></div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Trend" />
        <div className="p-5"><Trend points={an.trend} /></div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {grouped.map(({ s, chapters }) => (
          <Card key={s.subject!.id}>
            <CardHeader title={`${s.subject!.name} — chapter accuracy`} sub={`${chapters.length} chapters attempted`} />
            <div className="divide-y divide-line">
              {chapters.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-sm">{chapter.get(c.id)?.name}</span>
                  <Progress value={c.pct} className="w-32" color={c.pct >= 75 ? "bg-emerald-500" : c.pct >= 40 ? "bg-amber-500" : "bg-red-500"} />
                  <span className={cx("w-12 text-right text-xs font-bold", c.pct >= 75 ? "text-emerald-700" : c.pct >= 40 ? "text-amber-700" : "text-red-600")}>{c.pct}%</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
