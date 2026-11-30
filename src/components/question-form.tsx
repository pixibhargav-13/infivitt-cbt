"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Eye, Plus, Save, Trash2, X } from "lucide-react";
import { uid, useCurrentUser, useLookups, useStore } from "@/lib/store";
import type { Question, QuestionType } from "@/lib/types";
import { QTYPES, QuestionView } from "./domain";
import { Button, Card, CardHeader, Field, IconButton, Input, PageHeader, Select, Textarea, cx } from "./ui";
import { toast } from "./toast";

const AR = [
  { id: "a", text: "Both A and R are true, and R is the correct explanation of A." },
  { id: "b", text: "Both A and R are true, but R is not the correct explanation of A." },
  { id: "c", text: "A is true, but R is false." },
  { id: "d", text: "A is false, but R is true." },
];
const TF = [{ id: "t", text: "True" }, { id: "f", text: "False" }];
const LETTERS = "abcdef";

function shapeFor(type: QuestionType, q: Question): Question {
  const base = { ...q, type, options: undefined, correct: undefined, answerText: undefined, numeric: undefined, pairs: undefined, reason: undefined };
  switch (type) {
    case "MCQ":
    case "MSQ":
      return { ...base, options: q.options && q.type !== "TRUE_FALSE" && q.type !== "ASSERTION" ? q.options : [0, 1, 2, 3].map((i) => ({ id: LETTERS[i], text: "" })), correct: type === "MCQ" ? (q.correct?.slice(0, 1) ?? []) : (q.correct ?? []), negative: type === "MCQ" ? 0.25 : 0 };
    case "TRUE_FALSE":
      return { ...base, options: TF, correct: ["t"], negative: 0 };
    case "ASSERTION":
      return { ...base, options: AR, correct: ["a"], reason: q.reason ?? "", negative: 0.25 };
    case "FILL_BLANK":
      return { ...base, answerText: "", negative: 0 };
    case "NUMERIC":
      return { ...base, numeric: { value: 0, tolerance: 0 }, negative: 0 };
    case "MATCH":
      return { ...base, pairs: [0, 1, 2, 3].map(() => ({ left: "", right: "" })), marks: Math.max(q.marks, 2), negative: 0 };
    case "SHORT":
      return { ...base, answerText: "", marks: 2, negative: 0 };
    case "LONG":
      return { ...base, answerText: "", marks: 5, negative: 0 };
  }
}

export function QuestionForm({ initial, prefill }: { initial?: Question; prefill?: { subjectId?: string; chapterId?: string } }) {
  const router = useRouter();
  const { teacher } = useCurrentUser();
  const subjects = useStore((s) => s.subjects);
  const upsert = useStore((s) => s.upsert);
  const { className } = useLookups();
  const mySubjects = subjects.filter((s) => teacher?.subjectIds.includes(s.id));
  const firstSubject = subjects.find((s) => s.id === prefill?.subjectId) ?? mySubjects[0];

  const fresh = (): Question =>
    shapeFor("MCQ", {
      id: "",
      subjectId: firstSubject?.id ?? "",
      chapterId: prefill?.chapterId ?? firstSubject?.chapters[0]?.id ?? "",
      topic: "",
      type: "MCQ",
      text: "",
      explanation: "",
      difficulty: "Medium",
      marks: 1,
      negative: 0.25,
      bloom: "Understand",
      tags: [],
      createdBy: teacher?.id ?? "",
      createdAt: "",
    });

  const [q, setQ] = useState<Question>(initial ?? fresh());
  const [tagDraft, setTagDraft] = useState("");
  const [preview, setPreview] = useState(false);
  const subj = subjects.find((s) => s.id === q.subjectId);
  const chap = subj?.chapters.find((c) => c.id === q.chapterId);
  const set = (patch: Partial<Question>) => setQ((cur) => ({ ...cur, ...patch }));

  const validate = (): string | null => {
    if (!q.subjectId || !q.chapterId) return "Choose subject and chapter";
    if (!q.text.trim()) return q.type === "ASSERTION" ? "Enter the assertion" : "Enter the question text";
    if ((q.type === "MCQ" || q.type === "MSQ") && q.options?.some((o) => !o.text.trim())) return "Fill all options or remove empty ones";
    if ((q.type === "MCQ" || q.type === "MSQ") && !q.correct?.length) return "Mark the correct option";
    if (q.type === "MSQ" && (q.correct?.length ?? 0) < 2) return "Multi-correct needs at least two correct options";
    if (q.type === "ASSERTION" && !q.reason?.trim()) return "Enter the reason";
    if (q.type === "FILL_BLANK" && !q.answerText?.trim()) return "Enter the accepted answer";
    if (q.type === "MATCH" && q.pairs?.some((p) => !p.left.trim() || !p.right.trim())) return "Complete every pair";
    return null;
  };

  const save = (again: boolean) => {
    const err = validate();
    if (err) return toast(err, "error");
    const item = { ...q, id: q.id || uid("q"), createdBy: q.createdBy || teacher?.id || "", createdAt: q.createdAt || new Date().toISOString() };
    upsert("questions", item);
    toast(initial ? "Question updated" : "Question added to bank");
    if (again) {
      const keep = { subjectId: q.subjectId, chapterId: q.chapterId, topic: q.topic, difficulty: q.difficulty, tags: q.tags };
      setQ({ ...shapeFor(q.type, { ...fresh(), ...keep }), ...keep });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else router.push("/teacher/questions");
  };

  const opts = q.options ?? [];

  return (
    <>
      <PageHeader
        title={initial ? "Edit question" : "Add question"}
        sub="Tag it to a chapter once — reuse it in every test this semester."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Question Bank", href: "/teacher/questions" }, { label: initial ? "Edit" : "Add" }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setPreview(!preview)} className="xl:hidden"><Eye className="h-4 w-4" /> Preview</Button>
            {!initial && <Button variant="secondary" onClick={() => save(true)}><Plus className="h-4 w-4" /> Save & add another</Button>}
            <Button onClick={() => save(false)}><Save className="h-4 w-4" /> Save question</Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="1. Syllabus mapping" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Subject" required>
                <Select value={q.subjectId} onChange={(e) => { const s = subjects.find((x) => x.id === e.target.value); set({ subjectId: e.target.value, chapterId: s?.chapters[0]?.id ?? "", topic: "" }); }}>
                  {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name} — {className(s.classId)}</option>)}
                </Select>
              </Field>
              <Field label="Chapter" required>
                <Select value={q.chapterId} onChange={(e) => set({ chapterId: e.target.value, topic: "" })}>
                  {subj?.chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {c.name}</option>)}
                </Select>
              </Field>
              <Field label="Topic" className="sm:col-span-2">
                <Input list="topics" value={q.topic} onChange={(e) => set({ topic: e.target.value })} placeholder={chap?.topics.length ? `e.g. ${chap.topics[0]}` : "Optional"} />
                <datalist id="topics">{chap?.topics.map((t) => <option key={t} value={t} />)}</datalist>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="2. Question type" />
            <div className="grid gap-2.5 p-5 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
              {(Object.keys(QTYPES) as QuestionType[]).map((t) => {
                const M = QTYPES[t];
                const Icon = M.icon;
                const on = q.type === t;
                return (
                  <button key={t} type="button" onClick={() => !on && setQ(shapeFor(t, q))} className={cx("flex items-start gap-3 rounded-xl border p-3 text-left transition", on ? "border-brand-600 bg-brand-50 ring-4 ring-brand-100" : "border-line hover:border-brand-300")}>
                    <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-lg", on ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}><Icon className="h-[18px] w-[18px]" /></span>
                    <span>
                      <span className="block text-[13px] font-bold text-ink">{M.label}</span>
                      <span className="block text-[11.5px] leading-snug text-muted">{M.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="3. Question & answer" sub={QTYPES[q.type].auto ? "Auto-graded" : "Evaluated by teacher after the test"} />
            <div className="space-y-5 p-5">
              {q.type === "ASSERTION" ? (
                <>
                  <Field label="Assertion (A)" required><Textarea value={q.text} onChange={(e) => set({ text: e.target.value })} placeholder="Statement of assertion" /></Field>
                  <Field label="Reason (R)" required><Textarea value={q.reason ?? ""} onChange={(e) => set({ reason: e.target.value })} placeholder="Statement of reason" /></Field>
                </>
              ) : (
                <Field label="Question" required hint={q.type === "FILL_BLANK" ? "Use ____ (four underscores) where the blank goes." : "Supports Unicode maths: ², ³, √, π, θ, ≤, ≥, →, ×, ÷"}>
                  <Textarea value={q.text} onChange={(e) => set({ text: e.target.value })} className="min-h-28" placeholder="Type the question as students will see it" />
                </Field>
              )}

              {(q.type === "MCQ" || q.type === "MSQ") && (
                <Field label={q.type === "MCQ" ? "Options — click the circle to mark the correct answer" : "Options — tick every correct answer"}>
                  <div className="space-y-2.5">
                    {opts.map((o, i) => {
                      const ok = q.correct?.includes(o.id);
                      return (
                        <div key={o.id} className={cx("flex items-center gap-2.5 rounded-xl border p-2 pl-2.5 transition", ok ? "border-emerald-300 bg-emerald-50/60" : "border-line")}>
                          <button
                            type="button"
                            onClick={() => set({ correct: q.type === "MCQ" ? [o.id] : ok ? q.correct!.filter((c) => c !== o.id) : [...(q.correct ?? []), o.id] })}
                            className={cx("grid h-7 w-7 shrink-0 place-items-center border-2 transition", q.type === "MCQ" ? "rounded-full" : "rounded-md", ok ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 text-transparent hover:border-emerald-400")}
                            aria-label="Mark correct"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <span className="w-5 text-sm font-bold uppercase text-muted">{o.id}</span>
                          <input value={o.text} onChange={(e) => set({ options: opts.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} placeholder={`Option ${o.id.toUpperCase()}`} className="h-9 flex-1 bg-transparent text-sm outline-none" />
                          {opts.length > 2 && (
                            <IconButton onClick={() => { const next = opts.filter((_, j) => j !== i).map((x, j) => ({ ...x, id: LETTERS[j] })); const map = new Map(opts.filter((_, j) => j !== i).map((x, j) => [x.id, LETTERS[j]])); set({ options: next, correct: (q.correct ?? []).filter((c) => map.has(c)).map((c) => map.get(c)!) }); }} aria-label="Remove option"><X className="h-4 w-4" /></IconButton>
                          )}
                        </div>
                      );
                    })}
                    {opts.length < 6 && <Button variant="ghost" size="sm" onClick={() => set({ options: [...opts, { id: LETTERS[opts.length], text: "" }] })}><Plus className="h-3.5 w-3.5" /> Add option</Button>}
                  </div>
                </Field>
              )}

              {q.type === "TRUE_FALSE" && (
                <Field label="Correct answer">
                  <div className="flex gap-3">
                    {TF.map((o) => (
                      <button key={o.id} type="button" onClick={() => set({ correct: [o.id] })} className={cx("h-11 flex-1 rounded-xl border text-sm font-bold transition", q.correct?.[0] === o.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-line hover:border-brand-300")}>{o.text}</button>
                    ))}
                  </div>
                </Field>
              )}

              {q.type === "ASSERTION" && (
                <Field label="Correct option">
                  <div className="space-y-2">
                    {AR.map((o) => (
                      <label key={o.id} className={cx("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm", q.correct?.[0] === o.id ? "border-emerald-300 bg-emerald-50" : "border-line")}>
                        <input type="radio" checked={q.correct?.[0] === o.id} onChange={() => set({ correct: [o.id] })} className="accent-emerald-600" />
                        <b className="uppercase">{o.id}.</b> {o.text}
                      </label>
                    ))}
                  </div>
                </Field>
              )}

              {q.type === "FILL_BLANK" && (
                <Field label="Accepted answers" required hint="Separate alternatives with | — matching ignores case and spaces. e.g. since|Since">
                  <Input value={q.answerText ?? ""} onChange={(e) => set({ answerText: e.target.value })} placeholder="47" />
                </Field>
              )}

              {q.type === "NUMERIC" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Correct value" required><Input type="number" step="any" value={q.numeric?.value ?? 0} onChange={(e) => set({ numeric: { value: Number(e.target.value), tolerance: q.numeric?.tolerance ?? 0 } })} /></Field>
                  <Field label="Allowed tolerance (±)" hint="0 for exact integer answers"><Input type="number" step="any" value={q.numeric?.tolerance ?? 0} onChange={(e) => set({ numeric: { value: q.numeric?.value ?? 0, tolerance: Number(e.target.value) } })} /></Field>
                </div>
              )}

              {q.type === "MATCH" && (
                <Field label="Pairs — write each correct pair on one row. Column B is shuffled for students.">
                  <div className="space-y-2">
                    <div className="grid grid-cols-[1fr_1fr_36px] gap-2 text-xs font-semibold text-muted"><span>Column A</span><span>Column B (correct match)</span></div>
                    {q.pairs?.map((p, i) => (
                      <div key={i} className="grid grid-cols-[1fr_1fr_36px] gap-2">
                        <Input value={p.left} onChange={(e) => set({ pairs: q.pairs!.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })} placeholder={`Item ${i + 1}`} />
                        <Input value={p.right} onChange={(e) => set({ pairs: q.pairs!.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })} placeholder={`Match ${i + 1}`} />
                        {q.pairs!.length > 2 ? <IconButton onClick={() => set({ pairs: q.pairs!.filter((_, j) => j !== i) })} aria-label="Remove pair"><Trash2 className="h-4 w-4" /></IconButton> : <span />}
                      </div>
                    ))}
                    {(q.pairs?.length ?? 0) < 6 && <Button variant="ghost" size="sm" onClick={() => set({ pairs: [...(q.pairs ?? []), { left: "", right: "" }] })}><Plus className="h-3.5 w-3.5" /> Add pair</Button>}
                  </div>
                </Field>
              )}

              {(q.type === "SHORT" || q.type === "LONG") && (
                <Field label="Model answer / marking scheme" hint="Shown to the evaluating teacher, and to students after results.">
                  <Textarea value={q.answerText ?? ""} onChange={(e) => set({ answerText: e.target.value })} className="min-h-28" placeholder="Key points with step marks" />
                </Field>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="4. Solution / explanation" sub="Students see this after results are published" />
            <div className="p-5"><Textarea value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} placeholder="Explain the concept or show the working" /></div>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-22 xl:self-start">
          <Card>
            <CardHeader title="Scoring & tags" />
            <div className="grid grid-cols-2 gap-4 p-5">
              <Field label="Difficulty" className="col-span-2">
                <div className="grid grid-cols-3 gap-2">
                  {(["Easy", "Medium", "Hard"] as const).map((d) => (
                    <button key={d} type="button" onClick={() => set({ difficulty: d })} className={cx("h-9 rounded-lg border text-[13px] font-semibold transition", q.difficulty === d ? (d === "Easy" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : d === "Medium" ? "border-amber-500 bg-amber-50 text-amber-700" : "border-red-500 bg-red-50 text-red-700") : "border-line text-muted hover:border-slate-300")}>{d}</button>
                  ))}
                </div>
              </Field>
              <Field label="Marks"><Input type="number" min={0.5} step={0.5} value={q.marks} onChange={(e) => set({ marks: Number(e.target.value) })} /></Field>
              <Field label="Negative"><Input type="number" min={0} step={0.25} value={q.negative} onChange={(e) => set({ negative: Number(e.target.value) })} disabled={!QTYPES[q.type].auto} /></Field>
              <Field label="Bloom's level" className="col-span-2">
                <Select value={q.bloom} onChange={(e) => set({ bloom: e.target.value as Question["bloom"] })}>
                  {["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"].map((b) => <option key={b}>{b}</option>)}
                </Select>
              </Field>
              <Field label="Tags" className="col-span-2" hint="e.g. PYQ, NCERT, Board 2025, Olympiad">
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line p-1.5">
                  {q.tags.map((t) => (
                    <span key={t} className="flex items-center gap-1 rounded-md bg-sky-50 py-0.5 pl-2 pr-1 text-xs font-semibold text-sky-800">#{t}<button type="button" onClick={() => set({ tags: q.tags.filter((x) => x !== t) })} aria-label="Remove tag"><X className="h-3 w-3" /></button></span>
                  ))}
                  <input value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && tagDraft.trim()) { e.preventDefault(); set({ tags: [...new Set([...q.tags, tagDraft.trim()])] }); setTagDraft(""); } }} placeholder="Add tag ↵" className="h-7 min-w-20 flex-1 px-1 text-sm outline-none" />
                </div>
              </Field>
            </div>
          </Card>

          <Card className={cx(!preview && "hidden xl:block")}>
            <CardHeader title="Live preview" sub="As shown in the answer key" />
            <div className="p-5">
              {q.text.trim() ? <QuestionView q={q} /> : <p className="text-sm text-muted">Start typing the question to see a preview.</p>}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
