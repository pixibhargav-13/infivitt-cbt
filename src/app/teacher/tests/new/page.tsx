"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, FileText, ListPlus, Plus, Rocket, Save, Shuffle, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { uid, useCurrentUser, useLookups, useStore } from "@/lib/store";
import type { Difficulty, Question, QuestionType, Test, TestSection, TestType } from "@/lib/types";
import { DiffBadge, QTYPES, QuestionView, TypeBadge } from "@/components/domain";
import { Badge, Button, Card, CardHeader, EmptyState, Field, IconButton, Input, Modal, PageHeader, SearchInput, Select, Tabs, Textarea, Toggle, cx } from "@/components/ui";
import { toast } from "@/components/toast";

const TYPES: TestType[] = ["Class Test", "Unit Test", "Mid Semester", "End Semester", "Practice", "Mock Test"];
const STEPS = ["Details", "Questions", "Settings", "Review & send"];

const INSTRUCTIONS = `The test contains multiple sections. You can switch between sections at any time.
MCQ and Assertion–Reason questions carry negative marking as shown with each question.
Use "Save & Next" to save your answer. Use "Mark for Review" to revisit a question later.
The test is submitted automatically when the timer reaches zero.
Do not switch tabs or exit full screen. Repeated violations will auto-submit your test.`;

const toLocal = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function TestBuilder() {
  const router = useRouter();
  const params = useSearchParams();
  const { teacher } = useCurrentUser();
  const tests = useStore((s) => s.tests);
  const questions = useStore((s) => s.questions);
  const subjects = useStore((s) => s.subjects);
  const classes = useStore((s) => s.classes);
  const upsert = useStore((s) => s.upsert);
  const { className, chapter, question: qmap } = useLookups();

  const editId = params.get("edit");
  const preset = params.get("q")?.split(",").filter(Boolean) ?? [];

  const [test, setTest] = useState<Test>(() => {
    const existing = tests.find((t) => t.id === editId);
    if (existing) return existing;
    const presetQs = preset.map((id) => questions.find((q) => q.id === id)).filter(Boolean) as Question[];
    const firstSubj = subjects.find((s) => s.id === (presetQs[0]?.subjectId ?? teacher?.subjectIds[0]));
    const bySubject = new Map<string, string[]>();
    presetQs.forEach((q) => bySubject.set(q.subjectId, [...(bySubject.get(q.subjectId) ?? []), q.id]));
    const start = new Date(Date.now() + 86400000);
    start.setHours(10, 0, 0, 0);
    return {
      id: "",
      title: "",
      type: "Unit Test",
      classId: firstSubj?.classId ?? "",
      sectionsFor: classes.find((c) => c.id === firstSubj?.classId)?.sections ?? ["A"],
      semester: 2,
      sections: presetQs.length
        ? [...bySubject.entries()].map(([sid, ids]) => ({ id: uid("sec"), title: subjects.find((s) => s.id === sid)?.name ?? "Section", subjectId: sid, questionIds: ids }))
        : firstSubj ? [{ id: uid("sec"), title: firstSubj.name, subjectId: firstSubj.id, questionIds: [] }] : [],
      durationMin: 60,
      startAt: start.toISOString(),
      endAt: new Date(start.getTime() + 2 * 3600000).toISOString(),
      instructions: INSTRUCTIONS,
      settings: { shuffleQuestions: false, shuffleOptions: true, negativeMarking: true, showResult: true, allowSolutions: true, fullscreen: true, tabSwitchLimit: 3, calculator: false },
      status: "Draft",
      createdBy: teacher?.id ?? "",
      createdAt: new Date().toISOString(),
    };
  });
  const [step, setStep] = useState(0);
  const [activeSec, setActiveSec] = useState(test.sections[0]?.id ?? "");
  const set = (patch: Partial<Test>) => setTest((t) => ({ ...t, ...patch }));

  const teacherClasses = [...new Set(subjects.filter((s) => teacher?.subjectIds.includes(s.id)).map((s) => s.classId))];
  const cls = classes.find((c) => c.id === test.classId);
  const classSubjects = subjects.filter((s) => s.classId === test.classId);
  const allIds = test.sections.flatMap((s) => s.questionIds);
  const picked = allIds.map((id) => qmap.get(id)).filter(Boolean) as Question[];
  const totalMarks = picked.reduce((a, q) => a + q.marks, 0);

  const updateSection = (id: string, patch: Partial<TestSection>) => set({ sections: test.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });

  const validate = (upTo: number): string | null => {
    if (upTo >= 0) {
      if (!test.title.trim()) return "Give the test a title";
      if (!test.classId) return "Choose a class";
      if (!test.sectionsFor.length) return "Select at least one section of the class";
      if (new Date(test.endAt) <= new Date(test.startAt)) return "Window end must be after start";
    }
    if (upTo >= 1) {
      if (!test.sections.length) return "Add at least one section";
      if (!allIds.length) return "Add questions to the paper";
      const empty = test.sections.find((s) => !s.questionIds.length);
      if (empty) return `Section “${empty.title}” has no questions`;
    }
    return null;
  };

  const go = (n: number) => {
    if (n > step) {
      const err = validate(step);
      if (err) return toast(err, "error");
    }
    setStep(n);
    window.scrollTo({ top: 0 });
  };

  const save = (publish: boolean) => {
    const err = validate(1);
    if (err) return toast(err, "error");
    const id = test.id || uid("test");
    upsert("tests", { ...test, id, status: publish ? "Scheduled" : "Draft" }).then((saved) => {
      if (!saved) return;
      toast(publish ? "Sent to the admin for approval. Students will see it once it is approved." : "Saved as draft");
      router.push(`/teacher/tests/${saved.id}`);
    });
  };

  return (
    <>
      <PageHeader
        title={editId ? "Edit test paper" : "Create test paper"}
        sub="Assemble a paper from your question bank — by hand or with an auto-generated blueprint."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Test Papers", href: "/teacher/tests" }, { label: editId ? "Edit" : "Create" }]}
        actions={<Button variant="secondary" onClick={() => save(false)}><Save className="h-4 w-4" /> Save draft</Button>}
      />

      {/* stepper */}
      <Card className="mb-6 p-2">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => go(i)} className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition", step === i ? "bg-brand-600 text-white" : "hover:bg-slate-50")}>
              <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", step === i ? "bg-white text-brand-700" : i < step ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500")}>{i < step ? <Check className="h-4 w-4" /> : i + 1}</span>
              <span className="text-[13px] font-semibold">{s}</span>
            </button>
          ))}
        </div>
      </Card>

      {step === 0 && (
        <Card>
          <CardHeader title="Test details" />
          <div className="grid gap-5 p-5 md:grid-cols-2 xl:grid-cols-3">
            <Field label="Test title" required className="md:col-span-2"><Input value={test.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Unit Test 4 – Triangles & Circles" /></Field>
            <Field label="Test type">
              <Select value={test.type} onChange={(e) => set({ type: e.target.value as TestType })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
            </Field>
            <Field label="Class" required>
              <Select
                value={test.classId}
                onChange={(e) => {
                  const c = classes.find((x) => x.id === e.target.value);
                  const s = subjects.find((x) => x.classId === e.target.value && teacher?.subjectIds.includes(x.id)) ?? subjects.find((x) => x.classId === e.target.value);
                  const sec = s ? [{ id: uid("sec"), title: s.name, subjectId: s.id, questionIds: [] }] : [];
                  set({ classId: e.target.value, sectionsFor: c?.sections ?? [], sections: sec });
                  setActiveSec(sec[0]?.id ?? "");
                }}
              >
                <option value="">Select…</option>
                {classes.filter((c) => teacherClasses.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
              </Select>
            </Field>
            <Field label="For sections" required>
              <div className="flex flex-wrap gap-2">
                {cls?.sections.map((s) => {
                  const on = test.sectionsFor.includes(s);
                  return <button key={s} type="button" onClick={() => set({ sectionsFor: on ? test.sectionsFor.filter((x) => x !== s) : [...test.sectionsFor, s].sort() })} className={cx("h-10 w-12 rounded-xl border text-sm font-bold", on ? "border-brand-600 bg-brand-600 text-white" : "border-line text-muted")}>{s}</button>;
                })}
              </div>
            </Field>
            <Field label="Semester / term">
              <Select value={test.semester} onChange={(e) => set({ semester: Number(e.target.value) })}>
                {Array.from({ length: cls?.semesters ?? 2 }, (_, i) => <option key={i} value={i + 1}>Semester {i + 1}</option>)}
              </Select>
            </Field>
            <Field label="Window opens"><Input type="datetime-local" value={toLocal(test.startAt)} onChange={(e) => e.target.value && set({ startAt: new Date(e.target.value).toISOString() })} /></Field>
            <Field label="Window closes" hint="Students can start any time inside the window"><Input type="datetime-local" value={toLocal(test.endAt)} onChange={(e) => e.target.value && set({ endAt: new Date(e.target.value).toISOString() })} /></Field>
            <Field label="Duration (minutes)">
              <div className="flex gap-2">
                <Input type="number" min={5} value={test.durationMin} onChange={(e) => set({ durationMin: Number(e.target.value) })} />
                {[30, 60, 90, 180].map((m) => <button key={m} type="button" onClick={() => set({ durationMin: m })} className={cx("rounded-lg border px-2.5 text-xs font-semibold", test.durationMin === m ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted")}>{m}</button>)}
              </div>
            </Field>
          </div>
        </Card>
      )}

      {step === 1 && (
        <QuestionsPicker
          test={test}
          classSubjects={classSubjects}
          activeSec={activeSec}
          setActiveSec={setActiveSec}
          updateSection={updateSection}
          setSections={(sections) => set({ sections })}
          questions={questions}
          chapterName={(id) => chapter.get(id)?.name ?? ""}
        />
      )}

      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Exam rules" />
            <div className="space-y-4 p-5">
              <Toggle checked={test.settings.negativeMarking} onChange={(v) => set({ settings: { ...test.settings, negativeMarking: v } })} label="Negative marking" sub="Deduct the negative marks set on each question" />
              <Toggle checked={test.settings.shuffleQuestions} onChange={(v) => set({ settings: { ...test.settings, shuffleQuestions: v } })} label="Shuffle questions" sub="Different order for every student (within sections)" />
              <Toggle checked={test.settings.shuffleOptions} onChange={(v) => set({ settings: { ...test.settings, shuffleOptions: v } })} label="Shuffle options" sub="Reduce copying in the lab" />
              <Toggle checked={test.settings.fullscreen} onChange={(v) => set({ settings: { ...test.settings, fullscreen: v } })} label="Force full screen" sub="Leaving full screen is logged as a violation" />
              <Toggle checked={test.settings.calculator} onChange={(v) => set({ settings: { ...test.settings, calculator: v } })} label="On-screen calculator" sub="Basic calculator inside the exam window" />
              <Field label="Auto-submit after tab switches">
                <Select value={test.settings.tabSwitchLimit} onChange={(e) => set({ settings: { ...test.settings, tabSwitchLimit: Number(e.target.value) } })}>
                  {[1, 2, 3, 5, 10, 99].map((n) => <option key={n} value={n}>{n === 99 ? "Never" : `${n} switch${n > 1 ? "es" : ""}`}</option>)}
                </Select>
              </Field>
            </div>
          </Card>
          <div className="space-y-6">
            <Card>
              <CardHeader title="After submission" />
              <div className="space-y-4 p-5">
                <Toggle checked={test.settings.showResult} onChange={(v) => set({ settings: { ...test.settings, showResult: v } })} label="Show score immediately" sub="Written answers show as “pending evaluation”" />
                <Toggle checked={test.settings.allowSolutions} onChange={(v) => set({ settings: { ...test.settings, allowSolutions: v } })} label="Show solutions" sub="Students can review answers with explanations" />
              </div>
            </Card>
            <Card>
              <CardHeader title="Instructions" sub="One instruction per line" />
              <div className="p-5"><Textarea value={test.instructions} onChange={(e) => set({ instructions: e.target.value })} className="min-h-44 text-[13px]" /></div>
            </Card>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {test.sections.map((sec, si) => (
              <Card key={sec.id}>
                <CardHeader title={`Section ${String.fromCharCode(65 + si)} — ${sec.title}`} sub={`${sec.questionIds.length} questions · ${sec.questionIds.reduce((a, id) => a + (qmap.get(id)?.marks ?? 0), 0)} marks`} />
                <div className="divide-y divide-line">
                  {sec.questionIds.map((id, i) => {
                    const q = qmap.get(id);
                    if (!q) return null;
                    return (
                      <div key={id} className="flex gap-4 px-5 py-4">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap gap-2"><TypeBadge t={q.type} /><DiffBadge d={q.difficulty} /><Badge tone="gray">{q.marks}M</Badge></div>
                          <QuestionView q={q} compact />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
          <div className="space-y-5 xl:sticky xl:top-22 xl:self-start">
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
                <Badge tone="cyan" className="!bg-white/15 !text-white !ring-white/20">{test.type}</Badge>
                <h3 className="mt-2 text-lg font-extrabold">{test.title || "Untitled test"}</h3>
                <p className="text-sm text-brand-100">{className(test.classId)} · Sec {test.sectionsFor.join(", ")}</p>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
                <div className="py-3"><div className="text-xl font-extrabold">{allIds.length}</div><div className="text-[11px] text-muted">Questions</div></div>
                <div className="py-3"><div className="text-xl font-extrabold">{totalMarks}</div><div className="text-[11px] text-muted">Marks</div></div>
                <div className="py-3"><div className="text-xl font-extrabold">{test.durationMin}</div><div className="text-[11px] text-muted">Minutes</div></div>
              </div>
              <div className="space-y-2 p-5 text-sm">
                <div className="flex justify-between"><span className="text-muted">Opens</span><span className="font-semibold">{new Date(test.startAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span></div>
                <div className="flex justify-between"><span className="text-muted">Closes</span><span className="font-semibold">{new Date(test.endAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span></div>
                <div className="flex justify-between"><span className="text-muted">Negative marking</span><span className="font-semibold">{test.settings.negativeMarking ? "Yes" : "No"}</span></div>
                <div className="flex justify-between"><span className="text-muted">Full screen</span><span className="font-semibold">{test.settings.fullscreen ? "Enforced" : "Off"}</span></div>
              </div>
              <div className="space-y-2 border-t border-line p-5">
                <Button className="w-full" size="lg" onClick={() => save(true)}><Rocket className="h-4 w-4" /> Send for approval</Button>
                <p className="text-center text-xs text-muted">An admin approves the test before students can see it.</p>
                <Button className="w-full" variant="secondary" onClick={() => save(false)}><Save className="h-4 w-4" /> Save as draft</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-between">
        <Button variant="secondary" onClick={() => go(step - 1)} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Back</Button>
        {step < 3 && <Button onClick={() => go(step + 1)}>Next: {STEPS[step + 1]} <ArrowRight className="h-4 w-4" /></Button>}
      </div>
    </>
  );
}

function QuestionsPicker({ test, classSubjects, activeSec, setActiveSec, updateSection, setSections, questions, chapterName }: {
  test: Test;
  classSubjects: { id: string; name: string; chapters: { id: string; name: string }[] }[];
  activeSec: string;
  setActiveSec: (id: string) => void;
  updateSection: (id: string, patch: Partial<TestSection>) => void;
  setSections: (s: TestSection[]) => void;
  questions: Question[];
  chapterName: (id: string) => string;
}) {
  const sec = test.sections.find((s) => s.id === activeSec) ?? test.sections[0];
  const [mode, setMode] = useState<"bank" | "auto">("bank");
  const [chapterId, setChapterId] = useState("all");
  const [type, setType] = useState<"all" | QuestionType>("all");
  const [diff, setDiff] = useState<"all" | Difficulty>("all");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<Question | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const subj = classSubjects.find((s) => s.id === sec?.subjectId);
  const qmap = useMemo(() => new Map(questions.map((x) => [x.id, x])), [questions]);

  const pool = questions.filter(
    (x) => x.subjectId === sec?.subjectId && (chapterId === "all" || x.chapterId === chapterId) && (type === "all" || x.type === type) && (diff === "all" || x.difficulty === diff) && x.text.toLowerCase().includes(q.toLowerCase()),
  );

  // blueprint for auto mode
  const [blue, setBlue] = useState<Record<string, number>>({});
  const [mix, setMix] = useState({ Easy: 40, Medium: 40, Hard: 20 });
  const [objectiveOnly, setObjectiveOnly] = useState(true);

  if (!sec) {
    return (
      <Card>
        <EmptyState icon={<ListPlus className="h-6 w-6" />} title="No sections yet" sub="Add a subject section to start picking questions." action={<Button onClick={() => setAddOpen(true)}>Add section</Button>} />
        {addSectionModal()}
      </Card>
    );
  }

  const toggle = (id: string) => updateSection(sec.id, { questionIds: sec.questionIds.includes(id) ? sec.questionIds.filter((x) => x !== id) : [...sec.questionIds, id] });
  const move = (i: number, d: number) => {
    const ids = [...sec.questionIds];
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    updateSection(sec.id, { questionIds: ids });
  };

  const generate = () => {
    const chosen: string[] = [];
    let short = 0;
    for (const [cid, n] of Object.entries(blue)) {
      if (!n) continue;
      const avail = questions.filter((x) => x.chapterId === cid && (!objectiveOnly || QTYPES[x.type].auto));
      const want = { Easy: Math.round((n * mix.Easy) / 100), Medium: Math.round((n * mix.Medium) / 100), Hard: 0 };
      want.Hard = Math.max(0, n - want.Easy - want.Medium);
      const take: string[] = [];
      (["Easy", "Medium", "Hard"] as Difficulty[]).forEach((d) => {
        const list = avail.filter((x) => x.difficulty === d && !take.includes(x.id)).sort(() => Math.random() - 0.5);
        take.push(...list.slice(0, want[d]).map((x) => x.id));
      });
      // top-up from any difficulty if the bank is thin
      const rest = avail.filter((x) => !take.includes(x.id)).sort(() => Math.random() - 0.5);
      while (take.length < n && rest.length) take.push(rest.shift()!.id);
      short += n - take.length;
      chosen.push(...take);
    }
    if (!chosen.length) return toast("Set how many questions you want from each chapter", "error");
    updateSection(sec.id, { questionIds: chosen });
    toast(short ? `Generated ${chosen.length} questions — ${short} short because the bank has fewer in some chapters` : `Generated ${chosen.length} questions`, short ? "info" : "success");
  };

  const secQs = sec.questionIds.map((id) => qmap.get(id)).filter(Boolean) as Question[];
  const allQs = test.sections.flatMap((s) => s.questionIds).map((id) => qmap.get(id)).filter(Boolean) as Question[];
  const dcount = (d: Difficulty) => allQs.filter((x) => x.difficulty === d).length;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {test.sections.map((s, i) => (
            <button key={s.id} onClick={() => setActiveSec(s.id)} className={cx("flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition", s.id === sec.id ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:border-brand-300")}>
              <span className={cx("grid h-5 w-5 place-items-center rounded text-[10px]", s.id === sec.id ? "bg-white/20" : "bg-slate-100")}>{String.fromCharCode(65 + i)}</span>
              {s.title}
              <span className={cx("rounded-full px-1.5 text-[11px]", s.id === sec.id ? "bg-white/20" : "bg-slate-100")}>{s.questionIds.length}</span>
            </button>
          ))}
          <Button variant="soft" size="sm" onClick={() => setAddOpen(true)}><Plus className="h-3.5 w-3.5" /> Add section</Button>
          {test.sections.length > 1 && (
            <Button variant="ghost" size="sm" className="ml-auto hover:!text-red-600" onClick={() => { const rest = test.sections.filter((s) => s.id !== sec.id); setSections(rest); setActiveSec(rest[0]?.id ?? ""); }}>
              <Trash2 className="h-3.5 w-3.5" /> Remove section
            </Button>
          )}
        </div>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
            <Tabs value={mode} onChange={setMode} tabs={[{ value: "bank", label: <span className="flex items-center gap-1.5"><ListPlus className="h-3.5 w-3.5" />Pick from bank</span> }, { value: "auto", label: <span className="flex items-center gap-1.5"><Wand2 className="h-3.5 w-3.5" />Auto-generate</span> }]} />
            <Input value={sec.title} onChange={(e) => updateSection(sec.id, { title: e.target.value })} className="ml-auto h-9 w-52" aria-label="Section title" />
          </div>

          {mode === "bank" ? (
            <>
              <div className="flex flex-wrap gap-2 border-b border-line bg-slate-50/60 p-3">
                <Select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="h-9 w-56">
                  <option value="all">All chapters</option>
                  {subj?.chapters.map((c, i) => <option key={c.id} value={c.id}>{i + 1}. {c.name}</option>)}
                </Select>
                <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="h-9 w-40">
                  <option value="all">All types</option>
                  {(Object.keys(QTYPES) as QuestionType[]).map((t) => <option key={t} value={t}>{QTYPES[t].short}</option>)}
                </Select>
                <Select value={diff} onChange={(e) => setDiff(e.target.value as typeof diff)} className="h-9 w-32">
                  <option value="all">Any level</option><option>Easy</option><option>Medium</option><option>Hard</option>
                </Select>
                <SearchInput value={q} onChange={setQ} className="min-w-40 flex-1 [&_input]:h-9" />
                <Button size="sm" variant="secondary" onClick={() => updateSection(sec.id, { questionIds: [...new Set([...sec.questionIds, ...pool.map((x) => x.id)])] })}>Add all {pool.length}</Button>
              </div>
              <div className="thin-scroll max-h-[560px] divide-y divide-line overflow-y-auto">
                {pool.length === 0 && <EmptyState icon={<FileText className="h-6 w-6" />} title="No questions for these filters" sub="Add questions to the bank, or loosen the filters." />}
                {pool.map((x) => {
                  const on = sec.questionIds.includes(x.id);
                  return (
                    <div key={x.id} className={cx("flex items-start gap-3 px-4 py-3", on && "bg-brand-50/50")}>
                      <button onClick={() => toggle(x.id)} className={cx("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border transition", on ? "border-brand-600 bg-brand-600 text-white" : "border-line text-muted hover:border-brand-400 hover:text-brand-600")} aria-label={on ? "Remove" : "Add"}>
                        {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                      <button className="min-w-0 flex-1 text-left" onClick={() => setPreview(x)}>
                        <div className="flex flex-wrap items-center gap-1.5"><TypeBadge t={x.type} /><DiffBadge d={x.difficulty} /><span className="text-[11px] text-muted">{chapterName(x.chapterId)} · {x.marks}M</span></div>
                        <p className="mt-1 line-clamp-2 text-[13.5px]">{x.text}</p>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-5 p-5">
              <div className="flex items-start gap-3 rounded-xl bg-sky-50 p-3.5 text-[13px] text-sky-900">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                Set how many questions you want from each chapter and the difficulty mix. Questions are drawn at random from the bank — generate again for a different set (useful for Set A / Set B papers).
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {(["Easy", "Medium", "Hard"] as const).map((d) => (
                  <Field key={d} label={`${d} %`}><Input type="number" min={0} max={100} value={mix[d]} onChange={(e) => setMix({ ...mix, [d]: Number(e.target.value) })} /></Field>
                ))}
              </div>
              <Toggle checked={objectiveOnly} onChange={setObjectiveOnly} label="Objective questions only" sub="Skip short / long answers so the test is fully auto-graded" />
              <div className="overflow-hidden rounded-xl border border-line">
                <table className="tbl">
                  <thead><tr><th>Chapter</th><th>In bank</th><th className="w-36">Questions</th></tr></thead>
                  <tbody>
                    {subj?.chapters.map((c, i) => {
                      const avail = questions.filter((x) => x.chapterId === c.id && (!objectiveOnly || QTYPES[x.type].auto)).length;
                      return (
                        <tr key={c.id}>
                          <td className="text-[13px]"><span className="mr-2 text-muted">{i + 1}.</span>{c.name}</td>
                          <td><Badge tone={avail ? "blue" : "gray"}>{avail}</Badge></td>
                          <td><Input type="number" min={0} max={avail} value={blue[c.id] ?? 0} onChange={(e) => setBlue({ ...blue, [c.id]: Math.max(0, Number(e.target.value)) })} className="h-8 w-24" disabled={!avail} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={generate}><Shuffle className="h-4 w-4" /> Generate {Object.values(blue).reduce((a, b) => a + b, 0)} questions</Button>
                <Button variant="secondary" onClick={() => setBlue(Object.fromEntries((subj?.chapters ?? []).map((c) => [c.id, Math.min(2, questions.filter((x) => x.chapterId === c.id && (!objectiveOnly || QTYPES[x.type].auto)).length)])))}>Fill 2 per chapter</Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-5 xl:sticky xl:top-22 xl:self-start">
        <Card>
          <CardHeader title="Paper summary" />
          <div className="grid grid-cols-2 gap-3 p-5">
            <div className="rounded-xl bg-brand-50 p-3"><div className="text-2xl font-extrabold text-brand-700">{allQs.length}</div><div className="text-xs text-muted">Questions</div></div>
            <div className="rounded-xl bg-sky-50 p-3"><div className="text-2xl font-extrabold text-sky-700">{allQs.reduce((a, b) => a + b.marks, 0)}</div><div className="text-xs text-muted">Total marks</div></div>
            <div className="col-span-2">
              <div className="mb-1.5 flex justify-between text-xs text-muted"><span>Difficulty</span><span>E {dcount("Easy")} · M {dcount("Medium")} · H {dcount("Hard")}</span></div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="bg-emerald-500" style={{ width: `${(dcount("Easy") / Math.max(1, allQs.length)) * 100}%` }} />
                <div className="bg-amber-500" style={{ width: `${(dcount("Medium") / Math.max(1, allQs.length)) * 100}%` }} />
                <div className="bg-red-500" style={{ width: `${(dcount("Hard") / Math.max(1, allQs.length)) * 100}%` }} />
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title={`Section ${String.fromCharCode(65 + test.sections.indexOf(sec))} — ${sec.title}`} sub={`${secQs.length} questions · ${secQs.reduce((a, b) => a + b.marks, 0)} marks`} action={secQs.length > 0 && <Button variant="ghost" size="sm" onClick={() => updateSection(sec.id, { questionIds: [] })}>Clear</Button>} />
          <div className="thin-scroll max-h-[440px] divide-y divide-line overflow-y-auto">
            {secQs.length === 0 && <p className="p-5 text-sm text-muted">No questions yet. Pick from the bank or auto-generate.</p>}
            {secQs.map((x, i) => (
              <div key={x.id} className="flex items-center gap-2 px-4 py-2.5">
                <span className="w-5 text-xs font-bold text-muted">{i + 1}</span>
                <p className="min-w-0 flex-1 truncate text-[13px]" title={x.text}>{x.text}</p>
                <span className="text-[11px] text-muted">{x.marks}M</span>
                <div className="flex">
                  <IconButton className="h-7 w-7" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></IconButton>
                  <IconButton className="h-7 w-7" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></IconButton>
                  <IconButton className="h-7 w-7 hover:!text-red-600" onClick={() => toggle(x.id)} aria-label="Remove"><X className="h-3.5 w-3.5" /></IconButton>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Question preview" footer={preview && <Button onClick={() => { toggle(preview.id); setPreview(null); }}>{sec.questionIds.includes(preview.id) ? "Remove from section" : "Add to section"}</Button>}>
        {preview && <QuestionView q={preview} />}
      </Modal>
      {addSectionModal()}
    </div>
  );

  function addSectionModal() {
    return (
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add section" sub="Each section draws from one subject's question bank" size="sm">
        <div className="space-y-2">
          {classSubjects.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                const id = uid("sec");
                setSections([...test.sections, { id, title: s.name, subjectId: s.id, questionIds: [] }]);
                setActiveSec(id);
                setAddOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left text-sm font-semibold hover:border-brand-300 hover:bg-brand-50/50"
            >
              {s.name}
              <span className="text-xs font-normal text-muted">{questions.filter((x) => x.subjectId === s.id).length} Qs in bank</span>
            </button>
          ))}
        </div>
      </Modal>
    );
  }
}
