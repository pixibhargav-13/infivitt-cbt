"use client";

import { AlignLeft, ArrowLeftRight, CircleDot, FileText, Hash, ListChecks, Scale, TextCursorInput, ToggleLeft, Check, X } from "lucide-react";
import type { Difficulty, Question, QuestionType, TestStatus } from "@/lib/types";
import { Badge, cx, type Tone } from "./ui";

export const QTYPES: Record<QuestionType, { label: string; short: string; icon: typeof CircleDot; desc: string; auto: boolean }> = {
  MCQ: { label: "MCQ – Single correct", short: "MCQ", icon: CircleDot, desc: "One correct option out of 4", auto: true },
  MSQ: { label: "MCQ – Multiple correct", short: "Multi-correct", icon: ListChecks, desc: "Two or more correct options", auto: true },
  TRUE_FALSE: { label: "True / False", short: "True/False", icon: ToggleLeft, desc: "Statement is true or false", auto: true },
  FILL_BLANK: { label: "Fill in the blank", short: "Fill blank", icon: TextCursorInput, desc: "Short typed answer, auto-checked", auto: true },
  NUMERIC: { label: "Numerical / Integer", short: "Numerical", icon: Hash, desc: "Numeric answer with tolerance", auto: true },
  MATCH: { label: "Match the following", short: "Match", icon: ArrowLeftRight, desc: "Pair Column A with Column B", auto: true },
  ASSERTION: { label: "Assertion – Reason", short: "A–R", icon: Scale, desc: "CBSE-style A/R with fixed options", auto: true },
  SHORT: { label: "Short answer", short: "Short ans.", icon: AlignLeft, desc: "2–3 mark answer, teacher evaluates", auto: false },
  LONG: { label: "Long answer", short: "Long ans.", icon: FileText, desc: "5 mark answer, teacher evaluates", auto: false },
};

export const DIFF_TONE: Record<Difficulty, Tone> = { Easy: "green", Medium: "amber", Hard: "red" };

export function DiffBadge({ d }: { d: Difficulty }) {
  return <Badge tone={DIFF_TONE[d]} dot>{d}</Badge>;
}

export function TypeBadge({ t }: { t: QuestionType }) {
  const M = QTYPES[t];
  const Icon = M.icon;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-slate-700">
      <Icon className="h-3.5 w-3.5" />
      {M.short}
    </span>
  );
}

export const STATUS_TONE: Record<TestStatus, Tone> = { Draft: "gray", Scheduled: "blue", Live: "green", Completed: "violet" };

export function StatusBadge({ s }: { s: TestStatus }) {
  return (
    <Badge tone={STATUS_TONE[s]} dot>
      {s === "Live" && <span className="sr-only">live</span>}
      {s}
    </Badge>
  );
}

/** Read-only rendering of a question with its answer key. */
export function QuestionView({ q, showAnswer = true, compact = false }: { q: Question; showAnswer?: boolean; compact?: boolean }) {
  return (
    <div className={cx("space-y-3", compact && "text-[13.5px]")}>
      {q.type === "ASSERTION" ? (
        <div className="space-y-1.5">
          <p><span className="font-bold text-brand-700">Assertion (A): </span>{q.text}</p>
          <p><span className="font-bold text-cyan-brand">Reason (R): </span>{q.reason}</p>
        </div>
      ) : (
        <p className="whitespace-pre-line font-medium text-ink">{q.text}</p>
      )}

      {q.options && q.type !== "TRUE_FALSE" && (
        <div className={cx("grid gap-2", q.type !== "ASSERTION" && "sm:grid-cols-2")}>
          {q.options.map((o) => {
            const ok = showAnswer && q.correct?.includes(o.id);
            return (
              <div key={o.id} className={cx("flex items-start gap-2.5 rounded-lg border px-3 py-2", ok ? "border-emerald-300 bg-emerald-50" : "border-line bg-white")}>
                <span className={cx("grid h-5.5 w-5.5 shrink-0 place-items-center rounded-md text-[11px] font-bold uppercase", ok ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600")}>{o.id}</span>
                <span className="text-[13.5px]">{o.text}</span>
                {ok && <Check className="ml-auto h-4 w-4 shrink-0 text-emerald-600" />}
              </div>
            );
          })}
        </div>
      )}

      {q.type === "TRUE_FALSE" && showAnswer && (
        <p className="text-sm">Answer: <b className="text-emerald-700">{q.correct?.[0] === "t" ? "True" : "False"}</b></p>
      )}

      {q.type === "MATCH" && q.pairs && (
        <div className="overflow-hidden rounded-lg border border-line">
          <table className="w-full text-[13.5px]">
            <thead className="bg-slate-50 text-xs text-muted">
              <tr><th className="px-3 py-1.5 text-left">Column A</th><th className="px-3 py-1.5 text-left">Column B {showAnswer ? "(correct match)" : ""}</th></tr>
            </thead>
            <tbody>
              {q.pairs.map((p, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3 py-1.5">{i + 1}. {p.left}</td>
                  <td className="px-3 py-1.5">{String.fromCharCode(80 + i)}. {p.right}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAnswer && (q.type === "FILL_BLANK" || q.type === "NUMERIC" || q.type === "SHORT" || q.type === "LONG") && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[13.5px]">
          <span className="font-semibold text-emerald-800">{q.type === "SHORT" || q.type === "LONG" ? "Model answer: " : "Answer: "}</span>
          {q.type === "NUMERIC" ? `${q.numeric?.value}${q.numeric?.tolerance ? ` (± ${q.numeric.tolerance})` : ""}` : q.answerText?.split("|").join(" / ")}
        </div>
      )}

      {showAnswer && q.explanation && !compact && (
        <div className="rounded-lg bg-brand-50/70 px-3 py-2 text-[13px] text-brand-900">
          <span className="font-semibold">Explanation: </span>{q.explanation}
        </div>
      )}
    </div>
  );
}

export function VerdictIcon({ v }: { v: string }) {
  if (v === "correct") return <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-3.5 w-3.5" /></span>;
  if (v === "wrong") return <span className="grid h-6 w-6 place-items-center rounded-full bg-red-100 text-red-700"><X className="h-3.5 w-3.5" /></span>;
  if (v === "partial") return <span className="grid h-6 w-6 place-items-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">½</span>;
  if (v === "pending") return <span className="grid h-6 w-6 place-items-center rounded-full bg-sky-100 text-[10px] font-bold text-sky-700">…</span>;
  return <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">—</span>;
}

/** Simple vertical bar chart without dependencies. */
export function Bars({ data, max, height = 160, color = "#0047BA", suffix = "" }: { data: { label: string; value: number; color?: string }[]; max?: number; height?: number; color?: string; suffix?: string }) {
  const m = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-3" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[11px] font-bold text-ink">{d.value}{suffix}</span>
          <div className="w-full max-w-12 rounded-t-lg transition-all" style={{ height: `${(d.value / m) * 100}%`, minHeight: 4, background: d.color ?? color }} />
          <span className="w-full truncate text-center text-[11px] text-muted" title={d.label}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Small line/area sparkline chart. */
export function Trend({ points, height = 140, color = "#0047BA" }: { points: { label: string; value: number }[]; height?: number; color?: string }) {
  if (points.length === 0) return null;
  const w = 100;
  const max = 100;
  const step = points.length > 1 ? w / (points.length - 1) : 0;
  const xy = points.map((p, i) => [i * step, height - (p.value / max) * (height - 20) - 10] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        <defs>
          <linearGradient id="trendfill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${w},${height} L0,${height} Z`} fill="url(#trendfill)" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {xy.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.6" fill="white" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        {points.map((p, i) => <span key={i} className="truncate">{p.label}</span>)}
      </div>
    </div>
  );
}
