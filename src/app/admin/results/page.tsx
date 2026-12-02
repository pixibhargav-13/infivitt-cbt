"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, ChartColumn, TrendingUp, Users } from "lucide-react";
import { testStatus, useLookups, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { grade } from "@/lib/scoring";
import { Bars } from "@/components/domain";
import { Avatar, Badge, Card, CardHeader, EmptyState, PageHeader, Progress, Select, StatCard, fmtDate } from "@/components/ui";

export default function AdminResults() {
  const tests = useStore((s) => s.tests);
  const classes = useStore((s) => s.classes);
  const { reports } = useReports();
  const { className, student } = useLookups();
  const [picked, setClassId] = useState("");
  const classId = classes.some((c) => c.id === picked) ? picked : classes[0]?.id ?? "";

  const done = tests.filter((t) => t.classId === classId && testStatus(t) === "Completed").sort((a, b) => a.startAt.localeCompare(b.startAt));

  const toppers = useMemo(() => {
    const agg = new Map<string, { sum: number; n: number }>();
    done.forEach((t) =>
      reports.get(t.id)!.scored.forEach((s) => {
        const cur = agg.get(s.attempt.studentId) ?? { sum: 0, n: 0 };
        agg.set(s.attempt.studentId, { sum: cur.sum + s.summary.percent, n: cur.n + 1 });
      }),
    );
    return [...agg.entries()].map(([id, v]) => ({ id, avg: Math.round(v.sum / v.n), n: v.n })).sort((a, b) => b.avg - a.avg);
  }, [done, reports]);

  const sectionAvg = useMemo(() => {
    const cls = classes.find((c) => c.id === classId);
    return (cls?.sections ?? []).map((sec) => {
      const pcts = done.flatMap((t) => reports.get(t.id)!.scored.filter((s) => student.get(s.attempt.studentId)?.section === sec).map((s) => s.summary.percent));
      return { label: `Section ${sec}`, value: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0 };
    });
  }, [classes, classId, done, reports, student]);

  const overallAvg = toppers.length ? Math.round(toppers.reduce((a, b) => a + b.avg, 0) / toppers.length) : 0;

  return (
    <>
      <PageHeader
        title="Results & Reports"
        sub="Class-wise performance across completed exams."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Results" }]}
        actions={
          <Select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-60">
            {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
          </Select>
        }
      />

      {done.length === 0 ? (
        <Card><EmptyState icon={<ChartColumn className="h-6 w-6" />} title="No completed exams for this class yet" sub="Reports appear once an exam window closes." /></Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Completed exams" value={done.length} icon={<ChartColumn className="h-5 w-5" />} />
            <StatCard label="Students assessed" value={toppers.length} tone="cyan" icon={<Users className="h-5 w-5" />} />
            <StatCard label="Class average" value={`${overallAvg}%`} tone="green" icon={<TrendingUp className="h-5 w-5" />} foot={`Grade ${grade(overallAvg).grade}`} />
            <StatCard label="Class topper" value={<span className="text-lg">{student.get(toppers[0]?.id)?.name ?? "—"}</span>} tone="amber" icon={<Award className="h-5 w-5" />} foot={`${toppers[0]?.avg ?? 0}% average`} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2 overflow-hidden">
              <CardHeader title="Exam-wise summary" />
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Exam</th><th>Date</th><th>Appeared</th><th>Average</th><th>Highest</th><th>Lowest</th><th>Pass rate</th></tr></thead>
                  <tbody>
                    {done.map((t) => {
                      const r = reports.get(t.id)!;
                      return (
                        <tr key={t.id}>
                          <td><Link href={`/admin/exams/${t.id}`} className="font-semibold hover:text-brand-700">{t.title}</Link><div className="text-xs text-muted">{t.type}</div></td>
                          <td className="text-[13px]">{fmtDate(t.startAt)}</td>
                          <td>{r.appeared}/{r.eligible}</td>
                          <td><Badge tone="blue">{r.avg}%</Badge></td>
                          <td className="text-emerald-700">{r.highest}%</td>
                          <td className="text-red-600">{r.lowest}%</td>
                          <td><div className="flex items-center gap-2"><Progress value={r.passRate} className="w-20" color="bg-emerald-500" /><span className="text-xs">{r.passRate}%</span></div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card>
              <CardHeader title="Section-wise average" />
              <div className="p-5"><Bars data={sectionAvg} max={100} suffix="%" /></div>
            </Card>
          </div>

          <Card className="mt-6 overflow-hidden">
            <CardHeader title="Merit list" sub="Average percentage across completed exams" />
            <div className="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-3">
              {toppers.slice(0, 12).map((t, i) => {
                const s = student.get(t.id);
                const g = grade(t.avg);
                return (
                  <div key={t.id} className="flex items-center gap-3 bg-white px-5 py-3.5">
                    <span className={`w-6 text-center text-sm font-extrabold ${i < 3 ? "text-amber-500" : "text-muted"}`}>{i + 1}</span>
                    <Avatar name={s?.name ?? "?"} tone="cyan" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{s?.name}</div>
                      <div className="text-xs text-muted">{s?.rollNo} · Sec {s?.section} · {t.n} exams</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">{t.avg}%</div>
                      <span className="text-[11px] font-bold" style={{ color: g.color }}>{g.grade}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </>
  );
}
