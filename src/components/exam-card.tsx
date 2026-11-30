"use client";

import Link from "next/link";
import { CalendarClock, Clock, FileText, PlayCircle, Trophy } from "lucide-react";
import { testStatus, useLookups } from "@/lib/store";
import { questionCount, testTotal } from "@/lib/scoring";
import type { Attempt, Test } from "@/lib/types";
import { StatusBadge } from "./domain";
import { Button, Card, fmtDateTime } from "./ui";

export function ExamCard({ test, attempt }: { test: Test; attempt?: Attempt }) {
  const { question, subject } = useLookups();
  const st = testStatus(test);
  const done = !!attempt?.submittedAt;
  return (
    <Card className="flex flex-col overflow-hidden transition hover:shadow-lg hover:shadow-brand-900/5">
      <div className={`h-1.5 ${st === "Live" ? "bg-emerald-500" : st === "Scheduled" ? "bg-brand-500" : "bg-violet-500"}`} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{test.type}</span>
          <StatusBadge s={done && st === "Live" ? "Completed" : st} />
        </div>
        <h3 className="mt-3 font-bold leading-snug text-ink">{test.title}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {test.sections.map((s) => (
            <span key={s.id} className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: subject.get(s.subjectId)?.color ?? "#0047BA" }}>{s.title}</span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg bg-slate-50 py-2"><FileText className="mx-auto h-4 w-4 text-slate-400" /><div className="mt-1 font-bold">{questionCount(test)} Qs</div></div>
          <div className="rounded-lg bg-slate-50 py-2"><Trophy className="mx-auto h-4 w-4 text-slate-400" /><div className="mt-1 font-bold">{testTotal(test, question)} marks</div></div>
          <div className="rounded-lg bg-slate-50 py-2"><Clock className="mx-auto h-4 w-4 text-slate-400" /><div className="mt-1 font-bold">{test.durationMin} min</div></div>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted"><CalendarClock className="h-3.5 w-3.5" /> {fmtDateTime(test.startAt)} – {fmtDateTime(test.endAt)}</p>
        <div className="mt-4 flex-1" />
        {done ? (
          <Button variant="soft" href={`/student/results/${test.id}`}>View result</Button>
        ) : st === "Live" ? (
          <Button href={`/student/exams/${test.id}`}><PlayCircle className="h-4 w-4" /> {attempt ? "Resume exam" : "Start exam"}</Button>
        ) : st === "Scheduled" ? (
          <Link href={`/student/exams/${test.id}`} className="text-center text-[13px] font-semibold text-brand-600 hover:underline">View instructions</Link>
        ) : (
          <span className="text-center text-xs text-muted">Missed</span>
        )}
      </div>
    </Card>
  );
}
