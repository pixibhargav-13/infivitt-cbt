"use client";

import { useState } from "react";
import Link from "next/link";
import { Landmark, Pencil, Plus, Trash2, Layers, Users, LibraryBig } from "lucide-react";
import { uid, useStore } from "@/lib/store";
import type { Board } from "@/lib/types";
import { Button, Card, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, PageHeader, Textarea, cx } from "@/components/ui";
import { toast } from "@/components/toast";

const COLORS = ["#0047BA", "#009FD9", "#7C3AED", "#E8590C", "#0B8A5E", "#B45309", "#DB2777"];

const blank = (): Board => ({ id: "", name: "", code: "", description: "", medium: "English", color: COLORS[0] });

export default function BoardsPage() {
  const boards = useStore((s) => s.boards);
  const classes = useStore((s) => s.classes);
  const subjects = useStore((s) => s.subjects);
  const students = useStore((s) => s.students);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const [edit, setEdit] = useState<Board | null>(null);
  const [del, setDel] = useState<Board | null>(null);

  const save = () => {
    if (!edit) return;
    if (!edit.code.trim() || !edit.name.trim()) return toast("Board code and name are required", "error");
    upsert("boards", { ...edit, id: edit.id || uid("b") });
    toast(edit.id ? "Board updated" : "Board added");
    setEdit(null);
  };

  return (
    <>
      <PageHeader
        title="Boards"
        sub="Education boards your school offers. Each board has its own classes and syllabus."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Boards" }]}
        actions={<Button onClick={() => setEdit(blank())}><Plus className="h-4 w-4" /> Add board</Button>}
      />

      {boards.length === 0 ? (
        <Card><EmptyState icon={<Landmark className="h-6 w-6" />} title="No boards yet" sub="Add CBSE, ICSE or your state board to get started." action={<Button onClick={() => setEdit(blank())}>Add board</Button>} /></Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {boards.map((b) => {
            const cls = classes.filter((c) => c.boardId === b.id);
            const ids = cls.map((c) => c.id);
            const subj = subjects.filter((x) => ids.includes(x.classId)).length;
            const st = students.filter((x) => ids.includes(x.classId)).length;
            return (
              <Card key={b.id} className="overflow-hidden">
                <div className="h-1.5" style={{ background: b.color }} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-xl text-sm font-extrabold text-white" style={{ background: b.color }}>{b.code.slice(0, 4)}</span>
                      <div>
                        <h3 className="font-bold text-ink">{b.code}</h3>
                        <p className="text-xs text-muted">Medium: {b.medium}</p>
                      </div>
                    </div>
                    <div className="flex">
                      <IconButton onClick={() => setEdit(b)} aria-label="Edit"><Pencil className="h-4 w-4" /></IconButton>
                      <IconButton onClick={() => setDel(b)} aria-label="Delete" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>
                    </div>
                  </div>
                  <p className="mt-3 text-[13.5px] font-medium leading-snug text-ink">{b.name}</p>
                  <p className="mt-1 text-xs text-muted">{b.description}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[
                      { icon: Layers, v: cls.length, l: "Classes" },
                      { icon: LibraryBig, v: subj, l: "Subjects" },
                      { icon: Users, v: st, l: "Students" },
                    ].map((m) => (
                      <div key={m.l} className="rounded-xl bg-slate-50 py-2.5">
                        <m.icon className="mx-auto h-4 w-4 text-slate-400" />
                        <div className="mt-1 text-lg font-extrabold text-ink">{m.v}</div>
                        <div className="text-[11px] text-muted">{m.l}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {cls.map((c) => (
                      <span key={c.id} className="rounded-md bg-brand-50 px-2 py-0.5 text-[11.5px] font-semibold text-brand-700">{c.name.replace("Class ", "")}{c.stream ? ` ${c.stream[0]}` : ""}</span>
                    ))}
                  </div>
                  <Link href={`/admin/classes?board=${b.id}`} className="mt-4 inline-block text-[13px] font-semibold text-brand-600 hover:underline">Manage classes →</Link>
                </div>
              </Card>
            );
          })}
          <button onClick={() => setEdit(blank())} className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-muted transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700">
            <Plus className="h-6 w-6" />
            <span className="text-sm font-semibold">Add another board</span>
          </button>
        </div>
      )}

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? "Edit board" : "Add board"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save board</Button></>}
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Short code" required><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} placeholder="e.g. CBSE" /></Field>
            <Field label="Medium of instruction"><Input value={edit.medium} onChange={(e) => setEdit({ ...edit, medium: e.target.value })} placeholder="English" /></Field>
            <Field label="Full name" required className="sm:col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Central Board of Secondary Education" /></Field>
            <Field label="Description" className="sm:col-span-2"><Textarea value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} placeholder="Curriculum notes" /></Field>
            <Field label="Colour tag" className="sm:col-span-2">
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setEdit({ ...edit, color: c })} className={cx("h-8 w-8 rounded-full ring-offset-2 transition", edit.color === c && "ring-2 ring-brand-400")} style={{ background: c }} aria-label={c} />
                ))}
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!del}
        onClose={() => setDel(null)}
        title="Delete board?"
        body={<>This removes <b>{del?.code}</b>. Its classes stay but will show without a board. This cannot be undone in the demo.</>}
        onConfirm={() => { if (del) { remove("boards", [del.id]); toast("Board deleted"); } }}
      />
    </>
  );
}
