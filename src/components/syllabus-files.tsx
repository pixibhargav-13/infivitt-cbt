"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, FileText, Trash2, Upload } from "lucide-react";
import { del, download, errorMessage, get, upload } from "@/lib/api";
import type { Subject } from "@/lib/types";
import { Badge, Button, Card, CardHeader, ConfirmModal, EmptyState, Field, IconButton, Input, Modal, Select, fmtDate } from "./ui";
import { toast } from "./toast";

interface SyllabusFile {
  id: number;
  chapterId?: number;
  chapterName?: string;
  title: string;
  fileName: string;
  sizeBytes: number;
  uploadedByName?: string;
  canDelete?: boolean;
  createdAt: string;
}

const MAX_BYTES = 20 * 1024 * 1024;
const WHOLE = "";

const fmtSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Syllabus PDFs of one subject: the full syllabus, or a document per chapter. */
export function SyllabusFiles({ subject }: { subject: Subject }) {
  const [files, setFiles] = useState<SyllabusFile[] | null>(null);
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [chapterId, setChapterId] = useState(WHOLE);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<SyllabusFile | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    get<SyllabusFile[]>(`/api/v1/subjects/${subject.id}/syllabus-files`)
      .then((r) => { if (alive) setFiles(r); })
      .catch((e) => { if (alive) { toast(errorMessage(e), "error"); setFiles([]); } });
    return () => { alive = false; };
  }, [subject.id, reload]);

  const closeAdd = () => {
    setAdding(false);
    setFile(null);
    setTitle("");
    setChapterId(WHOLE);
  };

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return toast("Only PDF files can be uploaded.", "error");
    if (f.size > MAX_BYTES) return toast("The file is larger than 20 MB.", "error");
    setFile(f);
    if (!title.trim()) setTitle(f.name.replace(/\.pdf$/i, ""));
  };

  const save = async () => {
    if (!file) return toast("Choose a PDF file first.", "error");
    const form = new FormData();
    form.append("file", file);
    if (title.trim()) form.append("title", title.trim());
    if (chapterId !== WHOLE) form.append("chapterId", chapterId);
    setBusy(true);
    try {
      await upload(`/api/v1/subjects/${subject.id}/syllabus-files`, form);
      toast("Syllabus uploaded");
      closeAdd();
      setReload((n) => n + 1);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const view = async (f: SyllabusFile) => {
    // Open the tab now, while the click still counts, then point it at the file once it arrives.
    const tab = window.open("", "_blank");
    try {
      const blob = await download(`/api/v1/syllabus-files/${f.id}/download`);
      const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      if (tab) tab.location.href = url;
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = f.fileName;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      toast(errorMessage(e), "error");
    }
  };

  const remove = async (f: SyllabusFile) => {
    try {
      await del(`/api/v1/syllabus-files/${f.id}`);
      toast("Document removed");
      setReload((n) => n + 1);
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Syllabus documents"
        sub="Upload the full syllabus, or a PDF for a single chapter."
        action={<Button size="sm" onClick={() => setAdding(true)}><Upload className="h-4 w-4" /> Upload PDF</Button>}
      />
      {files === null ? (
        <p className="px-5 py-6 text-sm text-muted">Loading…</p>
      ) : files.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title="No documents yet" sub="Upload a PDF of the syllabus for this subject." />
      ) : (
        <div className="divide-y divide-line">
          {files.map((f) => (
            <div key={f.id} className="flex items-center gap-3 px-5 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600"><FileText className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{f.title}</p>
                <p className="truncate text-xs text-muted">
                  {fmtSize(f.sizeBytes)} · {f.uploadedByName ?? "—"} · {fmtDate(f.createdAt)}
                </p>
              </div>
              <Badge tone={f.chapterId ? "blue" : "violet"}>{f.chapterName ?? "Full syllabus"}</Badge>
              <IconButton onClick={() => view(f)} aria-label={`Open ${f.title}`}><Eye className="h-4 w-4" /></IconButton>
              {f.canDelete && <IconButton onClick={() => setRemoving(f)} aria-label={`Remove ${f.title}`} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={adding}
        onClose={closeAdd}
        title="Upload syllabus PDF"
        sub={subject.name}
        footer={<><Button variant="secondary" onClick={closeAdd}>Cancel</Button><Button disabled={busy} onClick={save}>{busy ? "Uploading…" : "Upload"}</Button></>}
      >
        <div className="space-y-4">
          <Field label="PDF file" required hint="PDF only, up to 20 MB.">
            <input ref={picker} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" onClick={() => picker.current?.click()} className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-line px-4 py-4 text-left hover:border-brand-300">
              <Upload className="h-5 w-5 shrink-0 text-brand-600" />
              <span className="min-w-0 flex-1 truncate text-sm">{file ? `${file.name} · ${fmtSize(file.size)}` : "Choose a file"}</span>
            </button>
          </Field>
          <Field label="This document covers">
            <Select value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
              <option value={WHOLE}>Full syllabus of the subject</option>
              {subject.chapters.map((c, i) => (/^\d+$/.test(c.id) ? <option key={c.id} value={c.id}>Chapter {i + 1}: {c.name}</option> : null))}
            </Select>
          </Field>
          <Field label="Title" hint="Shown in the list. Leave as is to use the file name.">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} placeholder="Class 10 Mathematics syllabus 2026-27" />
          </Field>
        </div>
      </Modal>

      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove document?"
        body={<>Remove <b>{removing?.title}</b>? This can&apos;t be undone.</>}
        confirmLabel="Remove"
        onConfirm={() => { if (removing) remove(removing); }}
      />
    </Card>
  );
}
