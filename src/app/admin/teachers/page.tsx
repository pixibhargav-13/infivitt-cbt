"use client";

import { useState } from "react";
import { Mail, Pencil, Phone, Plus, Trash2, UserRound } from "lucide-react";
import { uid, useLookups, useStore } from "@/lib/store";
import type { Teacher } from "@/lib/types";
import { Avatar, Badge, Button, Card, Checkbox, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, PageHeader, SearchInput, Select, type Tone } from "@/components/ui";
import { ResetPasswordButton } from "@/components/account-password";
import { toast } from "@/components/toast";

const STATUS_TONE: Record<Teacher["status"], Tone> = { Active: "green", "On Leave": "amber", Inactive: "gray" };

const blank = (): Teacher => ({ id: "", name: "", email: "", phone: "", empId: "", qualification: "", subjectIds: [], status: "Active", joinedAt: new Date().toISOString().slice(0, 10) });

export default function TeachersPage() {
  const teachers = useStore((s) => s.teachers);
  const classes = useStore((s) => s.classes);
  const subjects = useStore((s) => s.subjects);
  const questions = useStore((s) => s.questions);
  const tests = useStore((s) => s.tests);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const { subject, className } = useLookups();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [edit, setEdit] = useState<Teacher | null>(null);
  const [del, setDel] = useState<Teacher | null>(null);

  const list = teachers.filter(
    (t) =>
      (status === "all" || t.status === status) &&
      (t.name + t.email + t.empId + t.subjectIds.map((s) => subject.get(s)?.name).join(" ")).toLowerCase().includes(q.toLowerCase()),
  );

  const save = () => {
    if (!edit) return;
    if (!edit.name.trim() || !edit.email.trim()) return toast("Name and email are required", "error");
    upsert("teachers", { ...edit, id: edit.id || uid("t"), empId: edit.empId || `SIS-T-${String(teachers.length + 1).padStart(3, "0")}` });
    toast(edit.id ? "Teacher updated" : "Teacher added");
    setEdit(null);
  };

  const toggleSubject = (id: string) => edit && setEdit({ ...edit, subjectIds: edit.subjectIds.includes(id) ? edit.subjectIds.filter((x) => x !== id) : [...edit.subjectIds, id] });

  return (
    <>
      <PageHeader
        title="Teachers"
        sub="Faculty accounts, their subjects and class-teacher responsibilities."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Teachers" }]}
        actions={<Button onClick={() => setEdit(blank())}><Plus className="h-4 w-4" /> Add teacher</Button>}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput value={q} onChange={setQ} placeholder="Search name, email, subject…" className="w-full sm:w-80" />
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="all">All statuses</option>
            <option>Active</option>
            <option>On Leave</option>
            <option>Inactive</option>
          </Select>
          <span className="ml-auto text-sm text-muted">{list.length} of {teachers.length}</span>
        </div>
        {list.length === 0 ? (
          <EmptyState icon={<UserRound className="h-6 w-6" />} title="No teachers found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Teacher</th><th>Contact</th><th>Subjects</th><th>Class teacher</th><th>Questions</th><th>Tests</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((t) => {
                  const [cid, sec] = t.classTeacherOf ? [t.classTeacherOf.slice(0, t.classTeacherOf.lastIndexOf("-")), t.classTeacherOf.split("-").pop()] : [];
                  return (
                    <tr key={t.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={t.name} />
                          <div>
                            <div className="font-semibold text-ink">{t.name}</div>
                            <div className="text-xs text-muted">{t.empId} · {t.qualification}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-xs text-muted">
                        <div className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{t.email}</div>
                        <div className="mt-0.5 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{t.phone}</div>
                      </td>
                      <td>
                        <div className="flex max-w-xs flex-wrap gap-1">
                          {t.subjectIds.map((id) => {
                            const s = subject.get(id);
                            if (!s) return null;
                            return <span key={id} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">{s.name} · {className(s.classId).split(" · ")[0].replace("Class ", "")}</span>;
                          })}
                        </div>
                      </td>
                      <td>{cid ? <Badge tone="cyan">{className(cid).split(" · ")[0]} – {sec}</Badge> : <span className="text-xs text-muted">—</span>}</td>
                      <td className="font-semibold">{questions.filter((x) => x.createdBy === t.id).length}</td>
                      <td className="font-semibold">{tests.filter((x) => x.createdBy === t.id).length}</td>
                      <td><Badge tone={STATUS_TONE[t.status]} dot>{t.status}</Badge></td>
                      <td>
                        <div className="flex justify-end">
                          <ResetPasswordButton person={t} />
                          <IconButton onClick={() => setEdit(t)} aria-label="Edit"><Pencil className="h-4 w-4" /></IconButton>
                          <IconButton onClick={() => setDel(t)} aria-label="Delete" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>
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

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title={edit?.id ? "Edit teacher" : "Add teacher"} sub="No email is sent. You get a temporary password to give a new teacher." footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save teacher</Button></>}>
        {edit && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Priya Iyer" /></Field>
              <Field label="Employee ID" hint="Auto-generated if left blank"><Input value={edit.empId} onChange={(e) => setEdit({ ...edit, empId: e.target.value })} placeholder="SIS-T-047" /></Field>
              <Field label="Email" required><Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} placeholder="name@school.edu.in" /></Field>
              <Field label="Mobile"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} placeholder="98xxx xxxxx" /></Field>
              <Field label="Qualification"><Input value={edit.qualification} onChange={(e) => setEdit({ ...edit, qualification: e.target.value })} placeholder="M.Sc., B.Ed." /></Field>
              <Field label="Joining date"><Input type="date" value={edit.joinedAt} onChange={(e) => setEdit({ ...edit, joinedAt: e.target.value })} /></Field>
              <Field label="Class teacher of">
                <Select value={edit.classTeacherOf ?? ""} onChange={(e) => setEdit({ ...edit, classTeacherOf: e.target.value || undefined })}>
                  <option value="">None</option>
                  {classes.flatMap((c) => c.sections.map((s) => <option key={c.id + s} value={`${c.id}-${s}`}>{className(c.id)} – {s}</option>))}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as Teacher["status"] })}>
                  <option>Active</option><option>On Leave</option><option>Inactive</option>
                </Select>
              </Field>
            </div>
            <Field label={`Subjects taught (${edit.subjectIds.length})`}>
              <div className="thin-scroll max-h-64 space-y-3 overflow-y-auto rounded-xl border border-line p-3">
                {classes.map((c) => {
                  const subs = subjects.filter((s) => s.classId === c.id);
                  if (!subs.length) return null;
                  return (
                    <div key={c.id}>
                      <p className="mb-1.5 text-xs font-bold text-muted">{className(c.id)}</p>
                      <div className="flex flex-wrap gap-2">
                        {subs.map((s) => (
                          <label key={s.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] ${edit.subjectIds.includes(s.id) ? "border-brand-300 bg-brand-50 font-semibold text-brand-800" : "border-line"}`}>
                            <Checkbox checked={edit.subjectIds.includes(s.id)} onChange={() => toggleSubject(s.id)} />
                            {s.name}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Remove teacher?" body={<>Remove <b>{del?.name}</b>? Their questions stay in the question bank.</>} confirmLabel="Remove" onConfirm={() => { if (del) { remove("teachers", [del.id]); toast("Teacher removed"); } }} />
    </>
  );
}
