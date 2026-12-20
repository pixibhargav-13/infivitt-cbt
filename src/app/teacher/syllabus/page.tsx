"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useCurrentUser, useLookups, useStore } from "@/lib/store";
import { Badge, Card, CardHeader, PageHeader, Tabs } from "@/components/ui";
import { SyllabusFiles } from "@/components/syllabus-files";

export default function Syllabus() {
  const { teacher } = useCurrentUser();
  const subjects = useStore((s) => s.subjects);
  const questions = useStore((s) => s.questions);
  const { className } = useLookups();
  const mine = subjects.filter((s) => teacher?.subjectIds.includes(s.id));
  const [sid, setSid] = useState(mine[0]?.id ?? "");
  const subj = mine.find((s) => s.id === sid);

  const qs = questions.filter((q) => q.subjectId === sid);
  const covered = subj ? subj.chapters.filter((c) => qs.some((q) => q.chapterId === c.id)).length : 0;

  return (
    <>
      <PageHeader title="My Syllabus" sub="Upload syllabus PDFs and check chapter-wise question bank coverage before exams." crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "My Syllabus" }]} />
      <Tabs className="mb-5" value={sid} onChange={setSid} tabs={mine.map((s) => ({ value: s.id, label: `${s.name} · ${className(s.classId).split(" · ")[0].replace("Class ", "")}`, count: questions.filter((q) => q.subjectId === s.id).length }))} />
      {subj && <div className="mb-5"><SyllabusFiles key={subj.id} subject={subj} /></div>}
      {subj && (
        <Card className="overflow-hidden">
          <CardHeader title={`${subj.name} — ${className(subj.classId)}`} sub={`${covered} of ${subj.chapters.length} chapters have questions · ${qs.length} questions total`} />
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>#</th><th>Chapter</th><th>Topics</th><th>Easy</th><th>Medium</th><th>Hard</th><th>Coverage</th><th /></tr></thead>
              <tbody>
                {subj.chapters.map((c, i) => {
                  const cq = qs.filter((q) => q.chapterId === c.id);
                  const n = (d: string) => cq.filter((q) => q.difficulty === d).length;
                  const level = cq.length >= 5 ? { t: "Good", tone: "green" as const } : cq.length >= 2 ? { t: "Building", tone: "amber" as const } : cq.length ? { t: "Thin", tone: "red" as const } : { t: "Empty", tone: "gray" as const };
                  return (
                    <tr key={c.id}>
                      <td className="text-muted">{i + 1}</td>
                      <td className="font-semibold">{c.name}</td>
                      <td><div className="flex max-w-xs flex-wrap gap-1">{c.topics.map((t) => <span key={t} className="rounded bg-sky-50 px-1.5 text-[11px] text-sky-800">{t}</span>)}</div></td>
                      {(["Easy", "Medium", "Hard"] as const).map((d) => (
                        <td key={d}><span className={`inline-grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-xs font-bold ${n(d) ? (d === "Easy" ? "bg-emerald-100 text-emerald-800" : d === "Medium" ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800") : "bg-slate-50 text-slate-300"}`}>{n(d)}</span></td>
                      ))}
                      <td><Badge tone={level.tone}>{level.t} · {cq.length}</Badge></td>
                      <td><Link href={`/teacher/questions/new?subject=${subj.id}&chapter=${c.id}`} className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-600 hover:underline"><Plus className="h-3.5 w-3.5" />Add</Link></td>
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
