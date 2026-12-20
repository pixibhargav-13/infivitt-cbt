"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, GripVertical, LibraryBig, Pencil, Plus, Trash2, UserPlus, X, Check } from "lucide-react";
import { uid, useLookups, useStore } from "@/lib/store";
import type { Subject } from "@/lib/types";
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, PageHeader, Select, cx } from "@/components/ui";
import { SyllabusFiles } from "@/components/syllabus-files";
import { isServerId } from "@/lib/adapters";
import { toast } from "@/components/toast";

const COLORS = ["#0047BA", "#009FD9", "#0B8A5E", "#7C3AED", "#C2410C", "#B45309", "#DB2777"];

export default function SubjectsPage() {
  const params = useSearchParams();
  const boards = useStore((s) => s.boards);
  const classes = useStore((s) => s.classes);
  const subjects = useStore((s) => s.subjects);
  const teachers = useStore((s) => s.teachers);
  const questions = useStore((s) => s.questions);
  const upsert = useStore((s) => s.upsert);
  const upsertMany = useStore((s) => s.upsertMany);
  const remove = useStore((s) => s.remove);
  const { className } = useLookups();

  // The picks may predate the data loading (or name something deleted), so resolve them against
  // what is loaded: an unknown board/class falls back to the first one that exists.
  const [pickedClass, setClassId] = useState(params.get("class") ?? "");
  const [pickedBoard, setBoardId] = useState("");
  const pickedCls = classes.find((c) => c.id === pickedClass);
  const boardId = (pickedBoard && boards.some((b) => b.id === pickedBoard) ? pickedBoard : pickedCls?.boardId) ?? boards[0]?.id ?? "";
  const classId = pickedCls && pickedCls.boardId === boardId ? pickedCls.id : classes.find((c) => c.boardId === boardId)?.id ?? "";
  const classSubjects = subjects.filter((s) => s.classId === classId);
  const [selId, setSelId] = useState<string | null>(null);
  const sel = classSubjects.find((s) => s.id === selId) ?? classSubjects[0];

  const [edit, setEdit] = useState<Subject | null>(null);
  const [del, setDel] = useState<Subject | null>(null);
  const [assign, setAssign] = useState(false);
  const [newChapter, setNewChapter] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [topicDraft, setTopicDraft] = useState<Record<string, string>>({});

  const qCount = useMemo(() => {
    const m = new Map<string, number>();
    questions.forEach((q) => m.set(q.chapterId, (m.get(q.chapterId) ?? 0) + 1));
    return m;
  }, [questions]);

  const saveSubject = () => {
    if (!edit) return;
    if (!edit.name.trim()) return toast("Subject name is required", "error");
    if (!classes.some((c) => c.id === edit.classId)) return toast("Pick a class for this subject", "error");
    const id = edit.id || uid("s");
    const isNew = !edit.id;
    upsert("subjects", { ...edit, id }).then((saved) => {
      if (!saved) return;
      setSelId(saved.id);
      toast(isNew ? "Subject added" : "Subject updated");
    });
    setSelId(id);
    setEdit(null);
  };

  const updateSel = (patch: Partial<Subject>) => sel && upsert("subjects", { ...sel, ...patch });

  const addChapter = () => {
    if (!sel || !newChapter.trim()) return;
    updateSel({ chapters: [...sel.chapters, { id: uid(`${sel.id}-c`), name: newChapter.trim(), topics: [] }] });
    setNewChapter("");
    toast("Chapter added");
  };

  const assigned = sel ? teachers.filter((t) => t.subjectIds.includes(sel.id)) : [];

  return (
    <>
      <PageHeader
        title="Subjects & Syllabus"
        sub="Define subjects for each class and the chapter / topic structure teachers tag questions with."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Subjects & Syllabus" }]}
        actions={<Button onClick={() => setEdit({ id: "", classId, name: "", code: "", color: COLORS[0], chapters: [] })}><Plus className="h-4 w-4" /> Add subject</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card className="space-y-3 p-4">
            <Field label="Board">
              <Select value={boardId} onChange={(e) => { setBoardId(e.target.value); const first = classes.find((c) => c.boardId === e.target.value); if (first) setClassId(first.id); setSelId(null); }}>
                {boards.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}
              </Select>
            </Field>
            <Field label="Class">
              <Select value={classId} onChange={(e) => { setClassId(e.target.value); setSelId(null); }}>
                {classes.filter((c) => c.boardId === boardId).map((c) => <option key={c.id} value={c.id}>{c.name}{c.stream ? ` – ${c.stream}` : ""}</option>)}
              </Select>
            </Field>
          </Card>

          <Card>
            <CardHeader title={`${classSubjects.length} subjects`} sub={className(classId)} />
            <div className="p-2">
              {classSubjects.length === 0 && <p className="p-4 text-sm text-muted">No subjects yet for this class.</p>}
              {classSubjects.map((s) => {
                const n = questions.filter((q) => q.subjectId === s.id).length;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelId(s.id)}
                    className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition", sel?.id === s.id ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50")}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: s.color }}>{s.name.slice(0, 2).toUpperCase()}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                      <span className="block text-xs text-muted">Code {s.code} · {s.chapters.length} chapters · {n} Qs</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {sel ? (
          <div className="space-y-5">
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-xl text-white" style={{ background: sel.color }}><BookOpen className="h-6 w-6" /></span>
                  <div>
                    <h2 className="text-lg font-extrabold text-ink">{sel.name}</h2>
                    <p className="text-sm text-muted">{className(sel.classId)} · Subject code {sel.code}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEdit(sel)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <Button variant="secondary" size="sm" onClick={() => setDel(sel)} className="hover:!border-red-300 hover:!text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">Teachers</span>
                {assigned.map((t) => (
                  <span key={t.id} className="flex items-center gap-2 rounded-full bg-slate-50 py-1 pl-1 pr-3 text-[13px] font-semibold ring-1 ring-line">
                    <Avatar name={t.name} className="h-6 w-6 text-[10px]" />{t.name}
                  </span>
                ))}
                <Button variant="soft" size="sm" onClick={() => setAssign(true)}><UserPlus className="h-3.5 w-3.5" /> Assign</Button>
              </div>
            </Card>

            <Card>
              <CardHeader title="Syllabus" sub={`${sel.chapters.length} chapters · ${sel.chapters.reduce((a, c) => a + c.topics.length, 0)} topics`} />
              <div className="divide-y divide-line">
                {sel.chapters.map((ch, i) => (
                  <div key={ch.id} className="flex gap-3 px-5 py-3.5">
                    <GripVertical className="mt-1 h-4 w-4 shrink-0 text-slate-300" />
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-50 text-[11px] font-bold text-brand-700">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      {renaming?.id === ch.id ? (
                        <div className="flex gap-2">
                          <Input value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} className="h-8" autoFocus />
                          <IconButton onClick={() => { updateSel({ chapters: sel.chapters.map((c) => (c.id === ch.id ? { ...c, name: renaming.name } : c)) }); setRenaming(null); }}><Check className="h-4 w-4" /></IconButton>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-ink">{ch.name}</p>
                          <Badge tone="gray">{qCount.get(ch.id) ?? 0} Qs</Badge>
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {ch.topics.map((t) => (
                          <span key={t} className="flex items-center gap-1 rounded-md bg-sky-50 py-0.5 pl-2 pr-1 text-xs font-medium text-sky-800">
                            {t}
                            <button onClick={() => updateSel({ chapters: sel.chapters.map((c) => (c.id === ch.id ? { ...c, topics: c.topics.filter((x) => x !== t) } : c)) })} className="rounded hover:bg-sky-100" aria-label="Remove topic"><X className="h-3 w-3" /></button>
                          </span>
                        ))}
                        <input
                          value={topicDraft[ch.id] ?? ""}
                          onChange={(e) => setTopicDraft({ ...topicDraft, [ch.id]: e.target.value })}
                          onKeyDown={(e) => {
                            const v = (topicDraft[ch.id] ?? "").trim();
                            if (e.key === "Enter" && v) {
                              updateSel({ chapters: sel.chapters.map((c) => (c.id === ch.id ? { ...c, topics: [...c.topics, v] } : c)) });
                              setTopicDraft({ ...topicDraft, [ch.id]: "" });
                            }
                          }}
                          placeholder="+ topic"
                          className="w-24 rounded-md border border-dashed border-line px-2 py-0.5 text-xs outline-none focus:w-40 focus:border-brand-300"
                        />
                      </div>
                    </div>
                    <div className="flex shrink-0">
                      <IconButton onClick={() => setRenaming({ id: ch.id, name: ch.name })} aria-label="Rename"><Pencil className="h-3.5 w-3.5" /></IconButton>
                      <IconButton onClick={() => updateSel({ chapters: sel.chapters.filter((c) => c.id !== ch.id) })} aria-label="Delete chapter" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></IconButton>
                    </div>
                  </div>
                ))}
                <div className="flex gap-2 px-5 py-4">
                  <Input value={newChapter} onChange={(e) => setNewChapter(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addChapter()} placeholder="New chapter name, e.g. Probability" />
                  <Button onClick={addChapter}><Plus className="h-4 w-4" /> Add chapter</Button>
                </div>
              </div>
            </Card>
            {isServerId(sel.id) && <SyllabusFiles key={sel.id} subject={sel} />}
          </div>
        ) : (
          <Card><EmptyState icon={<LibraryBig className="h-6 w-6" />} title="No subject selected" sub="Add a subject for this class to define its syllabus." /></Card>
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit subject" : "Add subject"} footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={saveSubject}>Save subject</Button></>}>
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Subject name" required className="sm:col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Mathematics" /></Field>
            <Field label="Subject code"><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} placeholder="041" /></Field>
            <Field label="Class">
              <Select value={edit.classId} onChange={(e) => setEdit({ ...edit, classId: e.target.value })}>
                {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
              </Select>
            </Field>
            <Field label="Colour" className="sm:col-span-2">
              <div className="flex gap-2">
                {COLORS.map((c) => <button key={c} type="button" onClick={() => setEdit({ ...edit, color: c })} className={cx("h-8 w-8 rounded-full ring-offset-2", edit.color === c && "ring-2 ring-brand-400")} style={{ background: c }} aria-label={c} />)}
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <Modal open={assign} onClose={() => setAssign(false)} title="Assign teachers" sub={sel ? `${sel.name} · ${className(sel.classId)}` : ""} footer={<Button onClick={() => setAssign(false)}>Done</Button>}>
        <div className="space-y-1">
          {sel && teachers.map((t) => {
            const on = t.subjectIds.includes(sel.id);
            return (
              <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 hover:bg-slate-50">
                <Checkbox checked={on} onChange={(v) => upsertMany("teachers", [{ ...t, subjectIds: v ? [...t.subjectIds, sel.id] : t.subjectIds.filter((x) => x !== sel.id) }])} />
                <Avatar name={t.name} className="h-8 w-8" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className="block text-xs text-muted">{t.qualification}</span>
                </span>
              </label>
            );
          })}
        </div>
      </Modal>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete subject?" body={<>Delete <b>{del?.name}</b> and its syllabus? Questions tagged to it remain in the bank.</>} onConfirm={() => { if (del) { remove("subjects", [del.id]); setSelId(null); toast("Subject deleted"); } }} />
    </>
  );
}
