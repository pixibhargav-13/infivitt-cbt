"use client";

import { useState } from "react";
import { Check, Clock, Undo2 } from "lucide-react";
import { errorMessage, post } from "@/lib/api";
import { useStore } from "@/lib/store";
import type { ReviewStatus, Test } from "@/lib/types";
import { Badge, Button, Field, Modal, Textarea, fmtDateTime } from "./ui";
import { toast } from "./toast";

/** Shown only while something is waiting or was sent back; approved work needs no label. */
export function ReviewBadge({ review }: { review?: ReviewStatus }) {
  if (review === "Pending") return <Badge tone="amber" dot>Awaiting approval</Badge>;
  if (review === "Rejected") return <Badge tone="red" dot>Sent back</Badge>;
  return null;
}

/** Tells the author (and the admin) where a test stands in approval. */
export function ReviewBanner({ test }: { test: Test }) {
  if (test.review === "Pending") {
    return (
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <b>Waiting for admin approval.</b> Students can&apos;t see this test until an admin approves it
          {test.submittedAt ? ` (sent ${fmtDateTime(test.submittedAt)})` : ""}.
        </p>
      </div>
    );
  }
  if (test.review === "Rejected") {
    return (
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
        <Undo2 className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <b>Sent back{test.reviewedBy ? ` by ${test.reviewedBy}` : ""}.</b> {test.reviewNote} Edit the test, then send it for approval again.
        </p>
      </div>
    );
  }
  return null;
}

/** Why something is being sent back. The note is shown to the teacher as written. */
export function SendBackModal({ open, onClose, what, onSend }: { open: boolean; onClose: () => void; what: string; onSend: (note: string) => Promise<void> }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!note.trim()) return toast("Say what should be fixed.", "error");
    setBusy(true);
    try {
      await onSend(note.trim());
      setNote("");
      onClose();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send back to the teacher"
      sub={what}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" disabled={busy} onClick={send}>Send back</Button></>}
    >
      <Field label="What should be fixed?" required hint="The teacher sees this note on the test or question.">
        <Textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Question 4 has two correct options. Fix the answer key." autoFocus />
      </Field>
    </Modal>
  );
}

/** Admin's two decisions on a test that is waiting. */
export function TestReviewActions({ test, size = "md" }: { test: Test; size?: "sm" | "md" }) {
  const refresh = useStore((s) => s.refresh);
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState(false);
  if (test.review !== "Pending") return null;

  const approve = async () => {
    setBusy(true);
    try {
      await post(`/api/v1/tests/${test.id}/approve`);
      // Approving a test approves the questions in it, so both lists change.
      await Promise.all([refresh("tests"), refresh("questions")]);
      toast("Test approved. It is now published.");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size={size} variant="secondary" onClick={() => setBack(true)}><Undo2 className="h-4 w-4" /> Send back</Button>
      <Button size={size} variant="success" disabled={busy} onClick={approve}><Check className="h-4 w-4" /> Approve and publish</Button>
      <SendBackModal
        open={back}
        onClose={() => setBack(false)}
        what={test.title}
        onSend={async (note) => {
          await post(`/api/v1/tests/${test.id}/reject`, { note });
          await refresh("tests");
          toast("Test sent back to the teacher");
        }}
      />
    </>
  );
}
