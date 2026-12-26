"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Copy, KeyRound } from "lucide-react";
import { errorMessage, post } from "@/lib/api";
import { Button, ConfirmModal, IconButton, Modal } from "@/components/ui";
import { toast } from "@/components/toast";

export interface IssuedPassword { name: string; login: string; temporaryPassword: string }

let listener: ((p: IssuedPassword) => void) | null = null;

/** Shows a temporary password in a dialog that stays until staff confirm they have noted it down. */
export function showIssuedPassword(p: IssuedPassword) {
  listener?.(p);
}

/** Mounted once for the whole app. Several passwords issued in a row are shown one after another. */
export function IssuedPasswordDialog() {
  const [queue, setQueue] = useState<IssuedPassword[]>([]);
  const [copied, setCopied] = useState(false);
  const issued = queue[0];

  useEffect(() => {
    listener = (p) => setQueue((q) => [...q, p]);
    return () => { listener = null; };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issued.temporaryPassword);
      setCopied(true);
      toast("Copied");
    } catch {
      toast("Couldn't copy - select the text and copy it yourself", "error");
    }
  };

  // Only the footer button closes this: a stray click or Escape must not lose the password.
  return (
    <Modal
      open={!!issued}
      onClose={() => toast("Copy the password, then use the button below to close", "error")}
      title="Temporary password created"
      sub="Copy it now and give it to the person."
      size="sm"
      footer={<Button variant={copied ? "primary" : "secondary"} onClick={() => { setCopied(false); setQueue((q) => q.slice(1)); }}>{copied ? "Done" : "I've noted it down"}</Button>}
    >
      {issued && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> New password for {issued.name}</div>
          <div className="rounded-xl border border-line bg-slate-50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Sign-in email</p>
            <p className="mt-0.5 break-all text-sm font-semibold text-ink">{issued.login}</p>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-muted">Temporary password</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <code className="select-all break-all rounded-lg bg-white px-3 py-2 font-mono text-base font-bold text-brand-700 ring-1 ring-line">{issued.temporaryPassword}</code>
              <Button size="sm" variant="soft" onClick={() => void copy()}>{copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}</Button>
            </div>
          </div>
          <p className="text-[13px] text-muted">Any earlier password no longer works. If this one gets lost, you can create another.</p>
        </div>
      )}
    </Modal>
  );
}

/** Admin: give a teacher or student a new temporary password without waiting for a request from them. */
export function ResetPasswordButton({ person }: { person: { userId?: string; name: string; email: string; status: string } }) {
  const [ask, setAsk] = useState(false);
  const inactive = person.status === "Inactive";

  const reset = async () => {
    try {
      const c = await post<{ login: string; temporaryPassword: string }>(`/api/v1/users/${person.userId}/reset-password`);
      showIssuedPassword({ name: person.name, login: c.login, temporaryPassword: c.temporaryPassword });
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  return (
    <>
      <IconButton
        onClick={() => (inactive ? toast(`${person.name} is inactive and can't sign in. Set the status to Active first.`, "error") : setAsk(true))}
        disabled={!person.userId}
        aria-label={`Reset password of ${person.name}`}
        title="Reset password"
      >
        <KeyRound className="h-4 w-4" />
      </IconButton>
      <ConfirmModal
        open={ask}
        onClose={() => setAsk(false)}
        onConfirm={() => void reset()}
        title="Reset password?"
        body={<><b>{person.name}</b> ({person.email}) gets a new temporary password. Their current one stops working and they are signed out everywhere, even during an exam.</>}
        confirmLabel="Reset password"
        tone="primary"
      />
    </>
  );
}
