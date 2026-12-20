"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardList, Copy, Eye, Pencil, Trash2 } from "lucide-react";
import { testStatus, uid, useLookups, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { questionCount } from "@/lib/scoring";
import type { TestStatus } from "@/lib/types";
import { StatusBadge } from "./domain";
import { ReviewBadge } from "./review";
import { Badge, Card, ConfirmModal, EmptyState, IconButton, SearchInput, Select, Tabs, fmtDateTime } from "./ui";
import { toast } from "./toast";

export function TestTable({ basePath, ownerId, editable }: { basePath: string; ownerId?: string; editable?: boolean }) {
  const tests = useStore((s) => s.tests);
  const classes = useStore((s) => s.classes);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const { className, teacher } = useLookups();
  const { reports } = useReports();
  const [tab, setTab] = useState<"all" | "Pending" | TestStatus>("all");
  const [cls, setCls] = useState("all");
  const [q, setQ] = useState("");
  const [del, setDel] = useState<string | null>(null);

  const base = tests.filter((t) => !ownerId || t.createdBy === ownerId).map((t) => ({ t, st: testStatus(t) }));
  const list = base
    .filter((x) => (tab === "all" || (tab === "Pending" ? x.t.review === "Pending" : x.st === tab)) && (cls === "all" || x.t.classId === cls) && x.t.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.t.startAt.localeCompare(a.t.startAt));
  const count = (s: TestStatus) => base.filter((x) => x.st === s).length;

  const duplicate = (id: string) => {
    const t = tests.find((x) => x.id === id);
    if (!t) return;
    upsert("tests", { ...t, id: uid("test"), title: `${t.title} (copy)`, status: "Draft", createdAt: new Date().toISOString() });
    toast("Test duplicated as draft");
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: "All", count: base.length },
            { value: "Live", label: "Live", count: count("Live") },
            { value: "Scheduled", label: "Scheduled", count: count("Scheduled") },
            { value: "Completed", label: "Completed", count: count("Completed") },
            { value: "Draft", label: "Drafts", count: count("Draft") },
            { value: "Pending", label: "Awaiting approval", count: base.filter((x) => x.t.review === "Pending").length },
          ]}
        />
        <div className="ml-auto flex flex-wrap gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="Search tests…" className="w-56" />
          <Select value={cls} onChange={(e) => setCls(e.target.value)} className="w-52">
            <option value="all">All classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{className(c.id)}</option>)}
          </Select>
        </div>
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No tests here" sub="Create a test paper from your question bank." />
      ) : (
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Test</th><th>Class</th><th>Schedule</th><th>Paper</th><th>Submissions</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.map(({ t, st }) => {
                const r = reports.get(t.id)!;
                return (
                  <tr key={t.id}>
                    <td>
                      <Link href={`${basePath}/${t.id}`} className="font-semibold text-ink hover:text-brand-700">{t.title}</Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        <Badge tone="gray">{t.type}</Badge>
                        {!ownerId && <span>by {teacher.get(t.createdBy)?.name}</span>}
                      </div>
                    </td>
                    <td>{className(t.classId)}<div className="text-xs text-muted">Sec {t.sectionsFor.join(", ")} · Sem {t.semester}</div></td>
                    <td className="text-[13px]">{fmtDateTime(t.startAt)}<div className="text-xs text-muted">to {fmtDateTime(t.endAt)}</div></td>
                    <td className="text-[13px]">{questionCount(t)} Qs · {r.total} marks<div className="text-xs text-muted">{t.durationMin} min · {t.sections.length} section{t.sections.length > 1 ? "s" : ""}</div></td>
                    <td>{st === "Draft" || st === "Scheduled" ? <span className="text-xs text-muted">—</span> : <span className="font-semibold">{r.appeared}<span className="font-normal text-muted">/{r.eligible}</span></span>}</td>
                    <td><div className="flex flex-col items-start gap-1"><StatusBadge s={st} /><ReviewBadge review={t.review} /></div></td>
                    <td>
                      <div className="flex justify-end">
                        <Link href={`${basePath}/${t.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-700" aria-label="View"><Eye className="h-4 w-4" /></Link>
                        {editable && (st === "Draft" || st === "Scheduled") && (
                          <Link href={`/teacher/tests/new?edit=${t.id}`} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-700" aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
                        )}
                        {editable && <IconButton onClick={() => duplicate(t.id)} aria-label="Duplicate"><Copy className="h-4 w-4" /></IconButton>}
                        {editable && st !== "Live" && <IconButton onClick={() => setDel(t.id)} aria-label="Delete" className="hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></IconButton>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmModal open={!!del} onClose={() => setDel(null)} title="Delete test?" body="Questions stay in the bank; only this paper and its attempts are removed." onConfirm={() => { if (del) { remove("tests", [del]); toast("Test deleted"); } }} />
    </Card>
  );
}
