"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, Info } from "lucide-react";
import { uid, useCurrentUser, useLookups, useStore } from "@/lib/store";
import type { Difficulty, Question, QuestionType, Subject } from "@/lib/types";
import { download, parseCsv, toCsv } from "@/lib/csv";
import { DiffBadge, QTYPES, TypeBadge } from "@/components/domain";
import { Badge, Button, Card, CardHeader, Field, PageHeader, Select, Textarea, cx } from "@/components/ui";
import { toast } from "@/components/toast";

const HEAD = ["Type", "Chapter", "Topic", "Question", "Option A", "Option B", "Option C", "Option D", "Correct", "Answer", "Explanation", "Difficulty", "Marks", "Negative", "Tags"];

const SAMPLE: string[][] = [
  HEAD,
  ["MCQ", "1", "HCF & LCM", "The LCM of 12 and 18 is:", "36", "72", "6", "216", "A", "", "12 = 2²×3, 18 = 2×3² ⇒ LCM = 2²×3² = 36", "Easy", "1", "0.25", "NCERT"],
  ["MCQ", "Polynomials", "Zeroes", "The number of zeroes of a quadratic polynomial is at most:", "1", "2", "3", "4", "B", "", "Degree 2 ⇒ at most 2 zeroes", "Easy", "1", "0.25", "NCERT"],
  ["MSQ", "4", "Nature of roots", "Which of these equations have real roots?", "x² − 4 = 0", "x² + 1 = 0", "x² − 2x + 1 = 0", "x² + x + 1 = 0", "A;C", "", "Check D ≥ 0", "Medium", "2", "0", "PYQ"],
  ["TRUE_FALSE", "5", "nth term", "In an AP, the common difference can be negative.", "", "", "", "", "True", "", "e.g. 10, 7, 4, …", "Easy", "1", "0", ""],
  ["FILL_BLANK", "7", "Distance formula", "The distance between (0, 0) and (6, 8) is ____ units.", "", "", "", "", "", "10", "√(36 + 64) = 10", "Easy", "1", "0", ""],
  ["NUMERIC", "13", "Mean", "Find the median of 3, 7, 9, 11, 15.", "", "", "", "", "", "9", "Middle value", "Easy", "1", "0", ""],
  ["MATCH", "8", "Trigonometric ratios", "Match the ratio with its value.", "sin 30° => 1/2", "cos 0° => 1", "tan 45° => 1 (tan)", "sin 90° => 1 (sin)", "", "", "Standard angles", "Medium", "2", "0", ""],
  ["ASSERTION", "10", "Tangent to a circle", "The tangent at any point of a circle is perpendicular to the radius through the point of contact.", "The radius is the shortest distance from the centre to the tangent.", "", "", "", "A", "", "Both true, R explains A", "Medium", "1", "0.25", ""],
  ["SHORT", "11", "Sector and segment", "Find the area of a sector of a circle of radius 7 cm and angle 90°.", "", "", "", "", "", "Area = (90/360) × (22/7) × 7² = 38.5 cm²", "Use θ/360 × πr²", "Medium", "2", "0", ""],
  ["MCQ", "Chapter 99", "", "This row has an unknown chapter and no correct option", "a", "b", "", "", "", "", "", "Medium", "1", "0", ""],
];

interface Row { line: number; q?: Question; errors: string[] }

function resolveChapter(subject: Subject, v: string) {
  const s = v.trim();
  if (/^\d+$/.test(s)) return subject.chapters[Number(s) - 1];
  return subject.chapters.find((c) => c.name.toLowerCase() === s.toLowerCase());
}

function toQuestion(cells: string[], subject: Subject, teacherId: string, line: number): Row {
  const [type, ch, topic, text, a, b, c, d, correct, answer, explanation, difficulty, marks, negative, tags] = cells.map((x) => (x ?? "").trim());
  const errors: string[] = [];
  const t = type.toUpperCase() as QuestionType;
  if (!QTYPES[t]) errors.push(`Unknown type “${type}”`);
  const chap = resolveChapter(subject, ch);
  if (!chap) errors.push(`Chapter “${ch}” not in ${subject.name}`);
  if (!text) errors.push("Question text is empty");
  const diff = (["Easy", "Medium", "Hard"].find((x) => x.toLowerCase() === difficulty.toLowerCase()) ?? "Medium") as Difficulty;
  const q: Question = {
    id: uid("q"), subjectId: subject.id, chapterId: chap?.id ?? "", topic, type: t, text, explanation,
    difficulty: diff, marks: Number(marks) || 1, negative: Number(negative) || 0, bloom: diff === "Easy" ? "Remember" : diff === "Medium" ? "Apply" : "Analyse",
    tags: tags ? tags.split(/[;|]/).map((x) => x.trim()).filter(Boolean) : [], createdBy: teacherId, createdAt: new Date().toISOString(),
  };
  const letters = correct.toLowerCase().split(/[;, ]+/).filter(Boolean);
  const raw = [a, b, c, d].filter(Boolean);
  switch (t) {
    case "MCQ":
    case "MSQ":
      q.options = raw.map((x, i) => ({ id: "abcd"[i], text: x }));
      q.correct = letters;
      if (raw.length < 2) errors.push("Needs at least 2 options");
      if (!letters.length) errors.push("Correct option missing");
      else if (letters.some((l) => !q.options!.some((o) => o.id === l))) errors.push("Correct option not among options");
      if (t === "MCQ" && letters.length > 1) errors.push("MCQ allows one correct option — use MSQ");
      break;
    case "TRUE_FALSE":
      q.options = [{ id: "t", text: "True" }, { id: "f", text: "False" }];
      if (!/^(true|false|t|f)$/i.test(correct)) errors.push("Correct must be True or False");
      q.correct = [correct.toLowerCase().startsWith("t") ? "t" : "f"];
      break;
    case "FILL_BLANK":
      q.answerText = answer;
      if (!answer) errors.push("Answer is empty");
      break;
    case "NUMERIC": {
      const [v, tol] = answer.split("±");
      if (Number.isNaN(parseFloat(v))) errors.push("Answer must be a number");
      q.numeric = { value: parseFloat(v), tolerance: parseFloat(tol ?? "0") || 0 };
      break;
    }
    case "MATCH":
      q.pairs = raw.map((x) => { const [l, r] = x.split("=>").map((y) => y?.trim() ?? ""); return { left: l, right: r }; });
      if (q.pairs.length < 2 || q.pairs.some((p) => !p.left || !p.right)) errors.push("Write pairs as “Left => Right” in option columns");
      break;
    case "ASSERTION":
      q.reason = a;
      q.options = [
        { id: "a", text: "Both A and R are true, and R is the correct explanation of A." },
        { id: "b", text: "Both A and R are true, but R is not the correct explanation of A." },
        { id: "c", text: "A is true, but R is false." },
        { id: "d", text: "A is false, but R is true." },
      ];
      q.correct = letters.slice(0, 1);
      if (!a) errors.push("Reason (Option A column) is empty");
      if (!["a", "b", "c", "d"].includes(letters[0] ?? "")) errors.push("Correct must be A–D");
      break;
    case "SHORT":
    case "LONG":
      q.answerText = answer;
      break;
  }
  return { line, q: errors.length ? undefined : q, errors };
}

export default function BulkUpload() {
  const { teacher } = useCurrentUser();
  const subjects = useStore((s) => s.subjects);
  const upsertMany = useStore((s) => s.upsertMany);
  const { className } = useLookups();
  const mySubjects = subjects.filter((s) => teacher?.subjectIds.includes(s.id));
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? "");
  const [text, setText] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const subject = subjects.find((s) => s.id === subjectId);

  const rows: Row[] = useMemo(() => {
    if (!text.trim() || !subject || !teacher) return [];
    const parsed = parseCsv(text);
    const body = parsed[0]?.[0]?.toLowerCase() === "type" ? parsed.slice(1) : parsed;
    return body.map((cells, i) => toQuestion(cells, subject, teacher.id, i + 2));
  }, [text, subject, teacher]);
  const valid = rows.filter((r) => r.q);

  const importNow = () => {
    upsertMany("questions", valid.map((r) => r.q!));
    toast(`${valid.length} questions added to ${subject?.name}`);
    setDone(valid.length);
    setText("");
  };

  return (
    <>
      <PageHeader
        title="Bulk upload questions"
        sub="Upload a whole chapter or the full syllabus at once from Excel / Google Sheets."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Question Bank", href: "/teacher/questions" }, { label: "Bulk upload" }]}
      />

      {done !== null && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          <div className="flex-1"><p className="font-bold text-emerald-900">{done} questions imported</p><p className="text-sm text-emerald-800">They are now available in the question bank and the test builder.</p></div>
          <Button variant="success" href="/teacher/questions">View question bank</Button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="1. Choose subject" />
            <div className="flex flex-wrap items-end gap-4 p-5">
              <Field label="Questions will be added to" className="w-full sm:w-80">
                <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name} — {className(s.classId)}</option>)}
                </Select>
              </Field>
              <p className="pb-2.5 text-sm text-muted">{subject?.chapters.length} chapters — refer to a chapter by its number or exact name.</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="2. Upload or paste your sheet" sub="CSV file, or copy cells from Excel / Google Sheets and paste below" action={<Button variant="soft" size="sm" onClick={() => setText(toCsv(SAMPLE))}>Load sample data</Button>} />
            <div className="space-y-4 p-5">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-6 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50">
                <input type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setText(await f.text()); setDone(null); } }} />
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand-600 shadow-sm"><Upload className="h-6 w-6" /></span>
                <span className="font-semibold text-ink">Click to choose a CSV file</span>
                <span className="text-xs text-muted">Save your Excel sheet as “CSV UTF-8” · up to 2,000 rows</span>
              </label>
              <Textarea value={text} onChange={(e) => { setText(e.target.value); setDone(null); }} placeholder="…or paste rows here (include the header row)" className="min-h-36 font-mono text-xs" />
            </div>
          </Card>

          {rows.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader
                title="3. Review & import"
                sub={<span><b className="text-emerald-700">{valid.length} ready</b> · <b className="text-red-600">{rows.length - valid.length} with errors</b> (rows with errors are skipped)</span>}
                action={<Button onClick={importNow} disabled={!valid.length}><Upload className="h-4 w-4" /> Import {valid.length} questions</Button>}
              />
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Row</th><th>Status</th><th>Type</th><th>Question</th><th>Chapter</th><th>Level</th><th>Marks</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.line} className={cx(!r.q && "bg-red-50/40")}>
                        <td className="text-muted">{r.line}</td>
                        <td>{r.q ? <Badge tone="green">Ready</Badge> : <div className="space-y-0.5">{r.errors.map((e) => <div key={e} className="flex items-center gap-1 text-xs font-medium text-red-600"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{e}</div>)}</div>}</td>
                        <td>{r.q ? <TypeBadge t={r.q.type} /> : "—"}</td>
                        <td className="max-w-sm"><p className="line-clamp-2 text-[13px]">{r.q?.text ?? ""}</p></td>
                        <td className="text-xs text-muted">{r.q ? subject?.chapters.find((c) => c.id === r.q!.chapterId)?.name : ""}</td>
                        <td>{r.q && <DiffBadge d={r.q.difficulty} />}</td>
                        <td>{r.q?.marks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6 xl:sticky xl:top-22 xl:self-start">
          <Card>
            <CardHeader title="Template" />
            <div className="space-y-3 p-5">
              <p className="text-sm text-muted">One question per row. Use the same 15 columns for every question type.</p>
              <Button className="w-full" onClick={() => download("infivitt-question-template.csv", toCsv(SAMPLE.slice(0, 10)))}><Download className="h-4 w-4" /> Download template (.csv)</Button>
              <div className="flex flex-wrap gap-1">{HEAD.map((h) => <span key={h} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-600">{h}</span>)}</div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Column rules by type" action={<Info className="h-4 w-4 text-muted" />} />
            <div className="divide-y divide-line text-[12.5px]">
              {[
                ["MCQ", "Options A–D, Correct = A"],
                ["MSQ", "Options A–D, Correct = A;C"],
                ["TRUE_FALSE", "Correct = True / False"],
                ["FILL_BLANK", "Answer = since|Since (alternatives)"],
                ["NUMERIC", "Answer = 12.5 or 12.5±0.1"],
                ["MATCH", "Each option = Left => Right"],
                ["ASSERTION", "Question = A, Option A = R, Correct = A–D"],
                ["SHORT / LONG", "Answer = model answer"],
              ].map(([t, r]) => (
                <div key={t} className="flex gap-3 px-5 py-2.5"><span className="w-24 shrink-0 font-mono font-bold text-brand-700">{t}</span><span className="text-muted">{r}</span></div>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex gap-3">
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-cyan-brand" />
              <p className="text-[13px] text-muted">Tip: keep one sheet per subject with all chapters. Upload once at the start of the semester and every unit test, mid-sem and mock can pick from it. <Link href="/teacher/tests/new" className="font-semibold text-brand-600">Build a test →</Link></p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
