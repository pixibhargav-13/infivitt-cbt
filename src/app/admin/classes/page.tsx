"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Layers, Pencil, Plus, Trash2, X } from "lucide-react";
import { uid, useStore } from "@/lib/store";
import type { ClassLevel } from "@/lib/types";
import { Avatar, Badge, Button, Card, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, PageHeader, Select, Tabs } from "@/components/ui";
import { toast } from "@/components/toast";

export default function ClassesPage() {
  const params = useSearchParams();
  const boards = useStore((s) => s.boards);
  const classes = useStore((s) => s.classes);
  const subjects = useStore((s) => s.subjects);
  const students = useStore((s) => s.students);
  const teachers = useStore((s) => s.teachers);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const [board, setBoard] = useState(params.get("board") ?? "all");
  const [edit, setEdit] = useState<ClassLevel | null>(null);
  const [del, setDel] = useState<ClassLevel | null>(null);
  const [newSection, setNewSection] = useState("");

  const list = classes.filter((c) => board === "all" || c.boardId === board);

  const save = () => {
    if (!edit) return;
    if (!edit.boardId || !edit.name.trim()) return toast("Choose a board and class name", "error");
    if (edit.sections.length === 0) return toast("Add at least one section", "error");
    upsert("classes", { ...edit, id: edit.id || uid("c") });
    toast(edit.id ? "Class updated" : "Class added");
    setEdit(null);
  };

  const addSection = () => {
    if (!edit) return;
    const v = newSection.trim().toUpperCase();
    if (!v || edit.sections.includes(v)) return;
    setEdit({ ...edit, sections: [...edit.sections, v] });
    setNewSection("");
  };

  return (
    <>
      <PageHeader
        title="Classes & Sections"
        sub="Standards offered under each board, their streams and sections."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Classes" }]}
        actions={<Button onClick={() => setEdit({ id: "", boardId: board !== "all" ? board : boards[0]?.id ?? "", name: "", sections: ["A"], semesters: 2 })}><Plus className="h-4 w-4" /> Add class</Button>}
      />

      <Tabs
        className="mb-5"
        value={board}
        onChange={setBoard}
        tabs={[{ value: "all", label: "All boards", count: classes.length }, ...boards.map((b) => ({ value: b.id, label: b.code, count: classes.filter((c) => c.boardId === b.id).length }))]}
      />

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={<Layers className="h-6 w-6" />} title="No classes for this board" sub="Add a class like “Class 10” and its sections." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr><th>Class</th><th>Board</th><th>Sections</th><th>Subjects</th><th>Students</th><th>Class teachers</th><th>Semesters</th><th /></tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const b = boards.find((x) => x.id === c.boardId);
                  const subj = subjects.filter((s) => s.classId === c.id);
                  const ct = teachers.filter((t) => t.classTeacherOf?.startsWith(c.id + "-"));
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="font-bold text-ink">{c.name}</div>
                        {c.stream && <div className="text-xs text-muted">{c.stream} stream</div>}
                      </td>
                      <td>{b ? <Badge tone="blue">{b.code}</Badge> : <Badge tone="gray">—</Badge>}</td>
                      <td>
                        <div className="flex gap-1">
                          {c.sections.map((s) => (
                            <span key={s} className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">{s}</span>
                          ))}
                        </div>
                      </td>
                      <td><Link href={`/admin/subjects?class=${c.id}`} className="font-semibold text-brand-600 hover:underline">{subj.length} subjects</Link></td>
                      <td>{students.filter((s) => s.classId === c.id).length}</td>
                      <td>
                        {ct.length ? (
                          <div className="flex -space-x-2">
                            {ct.map((t) => <Avatar key={t.id} name={t.name} className="h-8 w-8 ring-2 ring-white" />)}
                          </div>
                        ) : <span className="text-xs text-muted">Not assigned</span>}
                      </td>
                      <td>{c.semesters}</td>
                      <td className="text-right">
                        <div className="flex justify-end">
                          <IconButton onClick={() => setEdit(c)} aria-label="Edit"><Pencil className="h-4 w-4" /></IconButton>
                          <IconButton onClick={() => setDel(c)} aria-label="Delete" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? "Edit class" : "Add class"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save class</Button></>}
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Board" required>
              <Select value={edit.boardId} onChange={(e) => setEdit({ ...edit, boardId: e.target.value })}>
                {boards.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
              </Select>
            </Field>
            <Field label="Class / Standard" required>
              <Select value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })}>
                <option value="">Select…</option>
                {Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`).map((n) => <option key={n}>{n}</option>)}
              </Select>
            </Field>
            <Field label="Stream" hint="Only for Class 11 & 12">
              <Select value={edit.stream ?? ""} onChange={(e) => setEdit({ ...edit, stream: (e.target.value || undefined) as ClassLevel["stream"] })}>
                <option value="">None</option>
                <option>Science</option>
                <option>Commerce</option>
                <option>Arts</option>
              </Select>
            </Field>
            <Field label="Semesters / terms per year">
              <Select value={edit.semesters} onChange={(e) => setEdit({ ...edit, semesters: Number(e.target.value) })}>
                <option value={1}>1 (Annual)</option>
                <option value={2}>2 (Semester)</option>
                <option value={3}>3 (Trimester)</option>
              </Select>
            </Field>
            <Field label="Sections" className="sm:col-span-2">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2">
                {edit.sections.map((s) => (
                  <span key={s} className="flex items-center gap-1 rounded-lg bg-brand-50 py-1 pl-2.5 pr-1 text-sm font-bold text-brand-700">
                    {s}
                    <button type="button" onClick={() => setEdit({ ...edit, sections: edit.sections.filter((x) => x !== s) })} className="rounded p-0.5 hover:bg-brand-100" aria-label={`Remove ${s}`}><X className="h-3.5 w-3.5" /></button>
                  </span>
                ))}
                <Input
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSection(); } }}
                  placeholder="Type & press Enter"
                  className="h-8 w-40 border-0 focus:ring-0"
                />
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title="Delete class?"
        body={<>Delete <b>{del?.name} {del?.stream}</b>? Subjects and students linked to it will become unassigned.</>}
        onConfirm={() => { if (del) { remove("classes", [del.id]); toast("Class deleted"); } }}
      />
    </>
  );
}
