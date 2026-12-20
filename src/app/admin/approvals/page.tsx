"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ClipboardCheck, Eye, Undo2 } from "lucide-react";
import { errorMessage, post } from "@/lib/api";
import { useLookups, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { questionCount } from "@/lib/scoring";
import type { Question } from "@/lib/types";
import { DiffBadge, QuestionView, TypeBadge } from "@/components/domain";
import { SendBackModal, TestReviewActions } from "@/components/review";
import { Badge, Button, Card, Checkbox, EmptyState, PageHeader, Tabs, fmtDateTime } from "@/components/ui";
import { toast } from "@/components/toast";

export default function AdminApprovals() {
  const tests = useStore((s) => s.tests);
  const questions = useStore((s) => s.questions);
  const refresh = useStore((s) => s.refresh);
  const { className, teacher, subject, chapter } = useLookups();
  const { reports } = useReports();
  const [tab, setTab] = useState<"tests" | "questions">("tests");
  const [picked, setPicked] = useState<string[]>([]);
  const [back, setBack] = useState<Question | null>(null);
  const [busy, setBusy] = useState(false);

  const pendingTests = tests.filter((t) => t.review === "Pending").sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));
  const pendingQs = questions.filter((q) => q.review === "Pending");
  const chosen = picked.filter((id) => pendingQs.some((q) => q.id === id));

  const approve = async (ids: string[]) => {
    if (!ids.length) return;
    setBusy(true);
    try {
      await post("/api/v1/questions/review/approve", { ids: ids.map(Number) });
      await refresh("questions");
      setPicked([]);
      toast(ids.length === 1 ? "Question approved" : `${ids.length} questions approved`);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Approvals"
        sub="Tests and questions from teachers wait here. A test reaches students only after you approve it."
        crumbs={[{ label: "Admin", href: "/admin" }, { label: "Approvals" }]}
      />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "tests", label: "Tests", count: pendingTests.length },
          { value: "questions", label: "Questions", count: pendingQs.length },
        ]}
      />

      {tab === "tests" && (
        pendingTests.length === 0 ? (
          <Card><EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="No tests waiting" sub="When a teacher publishes a test it appears here for your approval." /></Card>
        ) : (
          <div className="space-y-3">
            {pendingTests.map((t) => (
              <Card key={t.id} className="p-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/exams/${t.id}`} className="text-base font-semibold text-ink hover:text-brand-700">{t.title}</Link>
                      <Badge tone="gray">{t.type}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {className(t.classId)} · Sec {t.sectionsFor.join(", ")} · by {teacher.get(t.createdBy)?.name ?? "—"}
                      {t.submittedAt ? ` · sent ${fmtDateTime(t.submittedAt)}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-ink">
                      {questionCount(t)} questions · {reports.get(t.id)?.total ?? 0} marks · {t.durationMin} min · opens {fmtDateTime(t.startAt)}, closes {fmtDateTime(t.endAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="secondary" href={`/admin/exams/${t.id}`}><Eye className="h-4 w-4" /> View paper</Button>
                    <TestReviewActions test={t} size="sm" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {tab === "questions" && (
        pendingQs.length === 0 ? (
          <Card><EmptyState icon={<ClipboardCheck className="h-6 w-6" />} title="No questions waiting" sub="New and edited questions from teachers appear here." /></Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
              <Checkbox checked={chosen.length === pendingQs.length} onChange={(v) => setPicked(v ? pendingQs.map((q) => q.id) : [])} />
              <span className="text-sm text-muted">{chosen.length ? `${chosen.length} selected` : `${pendingQs.length} waiting`}</span>
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="secondary" disabled={busy || !chosen.length} onClick={() => approve(chosen)}><Check className="h-4 w-4" /> Approve selected</Button>
                <Button size="sm" variant="success" disabled={busy} onClick={() => approve(pendingQs.map((q) => q.id))}><Check className="h-4 w-4" /> Approve all</Button>
              </div>
            </div>
            <div className="divide-y divide-line">
              {pendingQs.map((q) => (
                <div key={q.id} className="flex items-start gap-3 px-4 py-4">
                  <Checkbox className="mt-1" checked={picked.includes(q.id)} onChange={(v) => setPicked(v ? [...picked, q.id] : picked.filter((p) => p !== q.id))} />
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <TypeBadge t={q.type} />
                      <DiffBadge d={q.difficulty} />
                      <Badge tone="gray">{q.marks}M{q.negative ? ` / −${q.negative}` : ""}</Badge>
                      <span className="text-xs text-muted">
                        {subject.get(q.subjectId)?.name} › {chapter.get(q.chapterId)?.name} · by {teacher.get(q.createdBy)?.name ?? "—"}
                      </span>
                    </div>
                    <QuestionView q={q} compact />
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <Button size="sm" variant="success" disabled={busy} onClick={() => approve([q.id])}><Check className="h-4 w-4" /> Approve</Button>
                    <Button size="sm" variant="secondary" onClick={() => setBack(q)}><Undo2 className="h-4 w-4" /> Send back</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )
      )}

      <SendBackModal
        open={!!back}
        onClose={() => setBack(null)}
        what={back?.text ?? ""}
        onSend={async (note) => {
          if (!back) return;
          await post(`/api/v1/questions/${back.id}/reject`, { note });
          await refresh("questions");
          toast("Question sent back to the teacher");
        }}
      />
    </>
  );
}
