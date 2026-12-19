"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { errorMessage, post } from "@/lib/api";
import { Button, Field, Input, Modal } from "@/components/ui";
import { toast } from "@/components/toast";

/** Lets the signed-in user replace their password. Every session ends afterwards, so they sign in again. */
export function ChangePasswordModal({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    setCurrent(""); setNext(""); setAgain("");
    onClose();
  };

  const save = async () => {
    if (!current || !next) return toast("Fill in your current and new password", "error");
    if (next.length < 8) return toast("The new password needs at least 8 characters", "error");
    if (next !== again) return toast("The two new passwords don't match", "error");
    setBusy(true);
    try {
      await post("/api/v1/auth/change-password", { currentPassword: current, newPassword: next });
      toast("Password changed. Sign in with your new password.");
      close();
      onChanged();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Change password"
      sub="You will be signed out and asked to sign in with the new password."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button onClick={() => void save()} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Change password</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Current password"><Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label="New password" hint="At least 8 characters, with a letter and a number.">
          <Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field label="New password again"><Input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}
