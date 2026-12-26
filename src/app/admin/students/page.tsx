"use client";

import { useMemo, useState } from "react";
import { Download, FileUp, Pencil, Plus, Trash2, Users } from "lucide-react";
import { uid, useLookups, useStore } from "@/lib/store";
import type { Student } from "@/lib/types";
import { Avatar, Badge, Button, Card, Checkbox, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, PageHeader, SearchInput, Select, Textarea } from "@/components/ui";
import { ResetPasswordButton } from "@/components/account-password";
import { toast } from "@/components/toast";

const PAGE = 15;

export default function StudentsPage() {
  const students = useStore((s) => s.students);
  const classes = useStore((s) => s.classes);
  const upsert = useStore((s) => s.upsert);
  const upsertMany = useStore((s) => s.upsertMany);
  const remove = useStore((s) => s.remove);
  const { className } = useLookups();

  const [classId, setClassId] = useState("all");
  const [section, setSection] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [edit, setEdit] = useState<Student | null>(null);
  const [delMany, setDelMany] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const cls = classes.find((c) => c.id === classId);
  const list = useMemo(
    () =>
      students.filter(
        (s) =>
          (classId === "all" || s.classId === classId) &&
          (section === "all" || s.section === section) &&
          (s.name + s.rollNo + s.email + s.guardian).toLowerCase().includes(q.toLowerCase()),
      ),
    [students, classId, section, q],
  );
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const rows = list.slice(page * PAGE, page * PAGE + PAGE);

  const save = () => {
    if (!edit) return;
    if (!edit.name.trim() || !edit.classId) return toast("Name and class are required", "error");
    upsert("students", { ...edit, id: edit.id || uid("st") });
    toast(edit.id ? "Student updated" : "Student added");
    setEdit(null);
  };

  const newStudent = (): Student => ({ id: "", name: "", rollNo: "", classId: cls?.id ?? classes[0]?.id ?? "", section: cls?.sections[0] ?? "A", email: "", phone: "", guardian: "", status: "Active" });

  return (
    <>
      <PageHeader
        title="Students"
        sub="Enrolment by class and section. Students sign in with their email or roll number."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Students" }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(true)}><FileUp className="h-4 w-4" /> Bulk import</Button>
            <Button onClick={() => setEdit(newStudent())}><Plus className="h-4 w-4" /> Add student</Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder="Search name, roll no, guardian…" className="w-full sm:w-72" />
          <Select value={classId} onChange={(e) => { setClassId(e.target.value); setSection("all"); setPage(0); }} className="w-56">
            <option value="all">All classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
          </Select>
          <Select value={section} onChange={(e) => { setSection(e.target.value); setPage(0); }} className="w-36" disabled={!cls}>
            <option value="all">All sections</option>
            {cls?.sections.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </Select>
          {picked.length > 0 && (
            <Button variant="danger" size="sm" onClick={() => setDelMany(true)}><Trash2 className="h-3.5 w-3.5" /> Delete {picked.length}</Button>
          )}
          <span className="ml-auto text-sm text-muted">{list.length} students</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<Users className="h-6 w-6" />} title="No students match" sub="Change the filters or import students from a spreadsheet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th className="w-10"><Checkbox checked={rows.every((r) => picked.includes(r.id))} onChange={(v) => setPicked(v ? [...new Set([...picked, ...rows.map((r) => r.id)])] : picked.filter((p) => !rows.some((r) => r.id === p)))} /></th>
                  <th>Student</th><th>Roll no.</th><th>Class</th><th>Guardian</th><th>Mobile</th><th>Status</th><th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td><Checkbox checked={picked.includes(s.id)} onChange={(v) => setPicked(v ? [...picked, s.id] : picked.filter((p) => p !== s.id))} /></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} tone="cyan" />
                        <div>
                          <div className="font-semibold text-ink">{s.name}</div>
                          <div className="text-xs text-muted">{s.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-[13px]">{s.rollNo}</td>
                    <td>{className(s.classId)} <Badge tone="gray" className="ml-1">{s.section}</Badge></td>
                    <td>{s.guardian}</td>
                    <td className="text-[13px]">{s.phone}</td>
                    <td><Badge tone={s.status === "Active" ? "green" : "gray"} dot>{s.status}</Badge></td>
                    <td><div className="flex justify-end"><ResetPasswordButton person={s} /><IconButton onClick={() => setEdit(s)} aria-label="Edit"><Pencil className="h-4 w-4" /></IconButton></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
          <span>Page {page + 1} of {pages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="secondary" size="sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit student" : "Add student"} footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save student</Button></>}>
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required className="sm:col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Class" required>
              <Select value={edit.classId} onChange={(e) => setEdit({ ...edit, classId: e.target.value, section: classes.find((c) => c.id === e.target.value)?.sections[0] ?? "A" })}>
                {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
              </Select>
            </Field>
            <Field label="Section">
              <Select value={edit.section} onChange={(e) => setEdit({ ...edit, section: e.target.value })}>
                {classes.find((c) => c.id === edit.classId)?.sections.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Roll number"><Input value={edit.rollNo} onChange={(e) => setEdit({ ...edit, rollNo: e.target.value })} placeholder="10A19" /></Field>
            <Field label="Status"><Select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as Student["status"] })}><option>Active</option><option>Inactive</option></Select></Field>
            <Field label="Email"><Input value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
            <Field label="Mobile"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label="Parent / guardian" className="sm:col-span-2"><Input value={edit.guardian} onChange={(e) => setEdit({ ...edit, guardian: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(list) => { upsertMany("students", list); toast(`${list.length} students imported`); setImportOpen(false); }}
      />

      <ConfirmModal open={delMany} onClose={() => setDelMany(false)} title={`Delete ${picked.length} students?`} body="Their past exam attempts remain in reports." onConfirm={() => { remove("students", picked); setPicked([]); toast("Students deleted"); }} />
    </>
  );
}

function ImportModal({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (s: Student[]) => void }) {
  const classes = useStore((s) => s.classes);
  const { className } = useLookups();
  const [picked, setClassId] = useState("");
  const classId = classes.some((c) => c.id === picked) ? picked : classes[0]?.id ?? "";
  const [text, setText] = useState("Name,Roll No,Section,Email,Mobile,Guardian\nIra Malhotra,9A09,A,ira.m@student.sunrise.edu.in,9824011122,Mr. Vivek Malhotra\nKunal Shah,9B01,B,kunal.s@student.sunrise.edu.in,9825099112,Mrs. Hetal Shah");

  const parsed = text
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split(/,|\t/).map((x) => x.trim()))
    .filter((c) => c[0]);

  const template = () => {
    const blob = new Blob(["Name,Roll No,Section,Email,Mobile,Guardian\n"], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "students-template.csv";
    a.click();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Bulk import students"
      sub="Paste rows from Excel / Google Sheets or a CSV file. First row is the header."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!parsed.length}
            onClick={() =>
              onImport(parsed.map((c) => ({ id: uid("st"), name: c[0], rollNo: c[1] ?? "", section: (c[2] || "A").toUpperCase(), email: c[3] ?? "", phone: c[4] ?? "", guardian: c[5] ?? "", classId, status: "Active" })))
            }
          >
            Import {parsed.length} students
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Import into class" className="w-64">
            <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
            </Select>
          </Field>
          <Button variant="soft" onClick={template}><Download className="h-4 w-4" /> Download template</Button>
          <label className="cursor-pointer">
            <input type="file" accept=".csv,.txt" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
            <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold hover:border-brand-300"><FileUp className="h-4 w-4" /> Choose CSV</span>
          </label>
        </div>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-32 font-mono text-xs" />
        {parsed.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-line">
            <table className="tbl">
              <thead><tr><th>#</th><th>Name</th><th>Roll</th><th>Sec</th><th>Email</th><th>Guardian</th></tr></thead>
              <tbody>
                {parsed.map((c, i) => (
                  <tr key={i}><td>{i + 1}</td><td className="font-semibold">{c[0]}</td><td>{c[1]}</td><td>{c[2]}</td><td className="text-xs">{c[3]}</td><td>{c[5]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}
