"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { useCurrentUser } from "@/lib/store";
import { useMyAnalytics } from "@/lib/student";
import { grade } from "@/lib/scoring";
import { Badge, Button, Card, EmptyState, PageHeader, Progress, fmtDate } from "@/components/ui";

export default function Results() {
  const { student } = useCurrentUser();
  const an = useMyAnalytics();
  if (!student) return null;

  const mine = [...an.trend].sort((x, y) => y.submittedAt.localeCompare(x.submittedAt));

  return (
    <>
      <PageHeader title="Results" sub="Scorecards for every exam you have written." crumbs={[{ label: "Student", href: "/student" }, { label: "Results" }]} />
      {mine.length === 0 ? (
        <Card><EmptyState icon={<Trophy className="h-6 w-6" />} title="No results yet" sub="Write your first exam to see the scorecard here." action={<Button href="/student/exams">My Exams</Button>} /></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Exam</th><th>Date</th><th>Score</th><th className="w-48">Percentage</th><th>Grade</th><th>Rank</th><th>Class avg</th><th /></tr></thead>
              <tbody>
                {mine.map((r) => {
                  const t = r.test;
                  const g = grade(r.value);
                  return (
                    <tr key={r.attemptId}>
                      <td><Link href={`/student/results/${t.id}`} className="font-semibold hover:text-brand-700">{t.title}</Link><div className="text-xs text-muted">{t.type} · {t.sections.map((x) => x.title).join(", ")}</div></td>
                      <td className="text-[13px]">{fmtDate(r.submittedAt)}</td>
                      <td><b>{r.score}</b><span className="text-muted">/{r.total}</span>{r.pending > 0 && <Badge tone="amber" className="ml-2">{r.pending} pending</Badge>}</td>
                      <td><div className="flex items-center gap-2"><Progress value={r.value} /><span className="w-10 text-xs font-bold">{r.value}%</span></div></td>
                      <td><span className="rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: g.color }}>{g.grade}</span></td>
                      <td>{r.rank ? `${r.rank}/${r.of}` : "—"}</td>
                      <td className="text-muted">{r.classAvg}%</td>
                      <td><Button variant="ghost" size="sm" href={`/student/results/${t.id}`}>Scorecard</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
