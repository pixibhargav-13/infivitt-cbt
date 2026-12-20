"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BookOpen, ChevronDown, Copy, FilePlus2, FileSpreadsheet, Pencil, Plus, Trash2 } from "lucide-react";
import { uid, useCurrentUser, useLookups, useStore } from "@/lib/store";
import type { Difficulty, QuestionType } from "@/lib/types";
import { DiffBadge, QTYPES, QuestionView, TypeBadge } from "@/components/domain";
import { ReviewBadge } from "@/components/review";
import { Badge, Button, Card, Checkbox, ConfirmModal, EmptyState, IconButton, PageHeader, SearchInput, Select, cx, fmtDate } from "@/components/ui";
import { toast } from "@/components/toast";

export default function QuestionBank() {
  const router = useRouter();
  const { teacher } = useCurrentUser();
  const questions = useStore((s) => s.questions);
  const subjects = useStore((s) => s.subjects);
  const tests = useStore((s) => s.tests);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const { subject, chapter, className, teacher: teacherMap } = useLookups();

  const mySubjects = subjects.filter((s) => teacher?.subjectIds.includes(s.id));
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? "all");
  const [chapterId, setChapterId] = useState("all");
  const [type, setType] = useState<"all" | QuestionType>("all");
  const [diff, setDiff] = useState<"all" | Difficulty>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [del, setDel] = useState<string[] | null>(null);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    tests.forEach((t) => t.sections.forEach((s) => s.questionIds.forEach((id) => m.set(id, (m.get(id) ?? 0) + 1))));
    return m;
  }, [tests]);

  const scope = subjectId === "all" ? questions.filter((x) => teacher?.subjectIds.includes(x.subjectId)) : questions.filter((x) => x.subjectId === subjectId);
  const list = scope.filter(
    (x) =>
      (chapterId === "all" || x.chapterId === chapterId) &&
      (type === "all" || x.type === type) &&
      (diff === "all" || x.difficulty === diff) &&
      (x.text + x.topic + x.tags.join(" ")).toLowerCase().includes(q.toLowerCase()),
  );
  const sel = subject.get(subjectId);

  const duplicate = (id: string) => {
    const src = questions.find((x) => x.id === id);
    if (!src || !teacher) return;
    upsert("questions", { ...src, id: uid("q"), createdBy: teacher.id, createdAt: new Date().toISOString() });
    toast("Question duplicated");
  };

  return (
    <>
      <PageHeader
        title="Question Bank"
        sub="Your reusable, chapter-wise question pool — use any question in any test this semester."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Question Bank" }]}
        actions={
          <>
            <Button variant="secondary" href="/teacher/questions/bulk"><FileSpreadsheet className="h-4 w-4" /> Bulk upload</Button>
            <Button href={`/teacher/questions/new${subjectId !== "all" ? `?subject=${subjectId}${chapterId !== "all" ? `&chapter=${chapterId}` : ""}` : ""}`}><Plus className="h-4 w-4" /> Add question</Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(QTYPES) as QuestionType[]).map((t) => {
          const n = scope.filter((x) => x.type === t).length;
          const Icon = QTYPES[t].icon;
          return (
            <button key={t} onClick={() => setType(type === t ? "all" : t)} className={cx("flex items-center gap-2 rounded-xl border px-3 py-2 text-[13px] font-semibold transition", type === t ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-slate-600 hover:border-brand-300")}>
              <Icon className="h-4 w-4" /> {QTYPES[t].short}
              <span className={cx("rounded-full px-1.5 text-[11px]", type === t ? "bg-white/20" : "bg-slate-100")}>{n}</span>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <Select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapterId("all"); }} className="w-64">
            <option value="all">All my subjects</option>
            {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name} — {className(s.classId)}</option>)}
          </Select>
          <Select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="w-64" disabled={!sel}>
            <option value="all">All chapters</option>
            {sel?.chapters.map((c, i) => <option key={c.id} value={c.id}>Ch {i + 1}. {c.name}</option>)}
          </Select>
          <Select value={diff} onChange={(e) => setDiff(e.target.value as typeof diff)} className="w-36">
            <option value="all">Any difficulty</option><option>Easy</option><option>Medium</option><option>Hard</option>
          </Select>
          <SearchInput value={q} onChange={setQ} placeholder="Search text, topic, tag…" className="min-w-52 flex-1" />
        </div>

        {picked.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-brand-50 px-4 py-2.5 text-sm">
            <span className="font-semibold text-brand-800">{picked.length} selected</span>
            <Button size="sm" onClick={() => router.push(`/teacher/tests/new?q=${picked.join(",")}`)}><FilePlus2 className="h-3.5 w-3.5" /> Create test with these</Button>
            <Button size="sm" variant="secondary" onClick={() => setDel(picked)}><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
            <button className="ml-auto text-xs font-semibold text-muted hover:text-ink" onClick={() => setPicked([])}>Clear</button>
          </div>
        )}

        <div className="flex items-center gap-3 border-b border-line bg-slate-50/70 px-4 py-2 text-xs font-semibold text-muted">
          <Checkbox checked={list.length > 0 && list.every((x) => picked.includes(x.id))} onChange={(v) => setPicked(v ? list.map((x) => x.id) : [])} />
          <span>{list.length} questions · {list.reduce((a, b) => a + b.marks, 0)} marks</span>
          <span className="ml-auto hidden sm:block">
            Easy {list.filter((x) => x.difficulty === "Easy").length} · Medium {list.filter((x) => x.difficulty === "Medium").length} · Hard {list.filter((x) => x.difficulty === "Hard").length}
          </span>
        </div>

        {list.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-6 w-6" />} title="No questions match" sub="Try another chapter or add questions to this chapter." action={<Button href="/teacher/questions/new">Add question</Button>} />
        ) : (
          <div className="divide-y divide-line">
            {list.map((x) => {
              const isOpen = open === x.id;
              const used = usage.get(x.id) ?? 0;
              return (
                <div key={x.id} className={cx("px-4 py-3.5 transition", isOpen && "bg-slate-50/60")}>
                  <div className="flex items-start gap-3">
                    <Checkbox className="mt-1" checked={picked.includes(x.id)} onChange={(v) => setPicked(v ? [...picked, x.id] : picked.filter((p) => p !== x.id))} />
                    <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : x.id)}>
                      <div className="flex flex-wrap items-center gap-2">
                        <TypeBadge t={x.type} />
                        <DiffBadge d={x.difficulty} />
                        <Badge tone="gray">{x.marks}M{x.negative ? ` / −${x.negative}` : ""}</Badge>
                        <ReviewBadge review={x.review} />
                        <span className="text-xs text-muted">{chapter.get(x.chapterId)?.name}{x.topic ? ` › ${x.topic}` : ""}</span>
                        {x.tags.map((t) => <span key={t} className="rounded bg-sky-50 px-1.5 text-[11px] font-semibold text-sky-700">#{t}</span>)}
                      </div>
                      <p className={cx("mt-1.5 text-[14px] text-ink", !isOpen && "line-clamp-1")}>{x.type === "ASSERTION" ? `A: ${x.text}` : x.text}</p>
                      {x.review === "Rejected" && x.reviewNote && <p className="mt-1 text-[13px] text-red-700">Admin: {x.reviewNote}</p>}
                    </button>
                    <div className="flex shrink-0 items-center">
                      <span className="mr-2 hidden text-right text-[11px] text-muted lg:block">
                        Used in {used} test{used === 1 ? "" : "s"}<br />{teacherMap.get(x.createdBy)?.name.split(" ")[0]} · {fmtDate(x.createdAt)}
                      </span>
                      <Link href={`/teacher/questions/${x.id}/edit`} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-700" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
                      <IconButton onClick={() => duplicate(x.id)} aria-label="Duplicate"><Copy className="h-4 w-4" /></IconButton>
                      <IconButton onClick={() => setDel([x.id])} aria-label="Delete" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>
                      <IconButton onClick={() => setOpen(isOpen ? null : x.id)} aria-label="Expand"><ChevronDown className={cx("h-4 w-4 transition", isOpen && "rotate-180")} /></IconButton>
                    </div>
                  </div>
                  {isOpen && <div className="ml-7 mt-3 rounded-xl border border-line bg-white p-4"><QuestionView q={x} /></div>}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.length ?? 0} question(s)?`} body="Tests that already use them will keep a gap. You can't undo this in the demo." onConfirm={() => { if (del) { remove("questions", del); setPicked([]); toast("Deleted"); } }} />
    </>
  );
}
