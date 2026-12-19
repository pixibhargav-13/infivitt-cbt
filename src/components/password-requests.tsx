"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, KeyRound, Loader2, RefreshCw } from "lucide-react";
import { errorMessage, get, post } from "@/lib/api";
import type { Role } from "@/lib/types";
import { Badge, Button, Card, CardHeader, ConfirmModal, EmptyState, Modal, PageHeader, fmtDateTime } from "@/components/ui";
import { toast } from "@/components/toast";

interface ResetRequest {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  status: "PENDING" | "RESOLVED" | "DISMISSED";
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

interface Issued { name: string; login: string; temporaryPassword: string }

const ROLE_LABEL = { ADMIN: "Admin", TEACHER: "Teacher", STUDENT: "Student" } as const;

/** Forgot-password requests raised from the sign-in page. Admins see everyone's; teachers see their own students'. */
export function PasswordRequests({ role }: { role: Extract<Role, "admin" | "teacher"> }) {
  const [rows, setRows] = useState<ResetRequest[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [dismiss, setDismiss] = useState<ResetRequest | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await get<ResetRequest[]>("/api/v1/password-reset-requests"));
    } catch (e) {
      toast(errorMessage(e), "error");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    get<ResetRequest[]>("/api/v1/password-reset-requests")
      .then((r) => { if (alive) setRows(r); })
      .catch((e) => { if (alive) { toast(errorMessage(e), "error"); setRows([]); } });
    return () => { alive = false; };
  }, []);

  const resolve = async (r: ResetRequest) => {
    setBusy(r.id);
    try {
      const c = await post<{ login: string; temporaryPassword: string }>(`/api/v1/password-reset-requests/${r.id}/resolve`);
      setIssued({ name: r.fullName, login: c.login, temporaryPassword: c.temporaryPassword });
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const doDismiss = async (r: ResetRequest) => {
    try {
      await post(`/api/v1/password-reset-requests/${r.id}/dismiss`);
      toast("Request dismissed");
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied");
    } catch {
      toast("Couldn't copy - select the text and copy it yourself", "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Password requests"
        sub={role === "admin"
          ? "Teachers and students who clicked “Forgot password” on the sign-in page."
          : "Students of your classes who clicked “Forgot password” on the sign-in page."}
        crumbs={[{ label: role === "admin" ? "Admin" : "Teacher", href: `/${role}` }, { label: "Password requests" }]}
        actions={<Button variant="secondary" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
      />

      <Card className="overflow-hidden">
        <CardHeader
          title="Waiting for a new password"
          sub="Reset gives a temporary password. Hand it to the person; they can change it from the menu at the top right after signing in."
        />
        {rows === null ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<KeyRound className="h-6 w-6" />} title="No requests waiting" sub="When someone asks for a password reset, it appears here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Asked</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-ink">{r.fullName}</td>
                    <td className="text-muted">{r.email}</td>
                    <td><Badge tone={r.role === "STUDENT" ? "blue" : r.role === "TEACHER" ? "violet" : "amber"}>{ROLE_LABEL[r.role]}</Badge></td>
                    <td className="whitespace-nowrap text-muted">{fmtDateTime(r.requestedAt)}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setDismiss(r)} disabled={busy === r.id}>Dismiss</Button>
                        <Button size="sm" onClick={() => void resolve(r)} disabled={busy === r.id}>
                          {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />} Reset password
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!issued}
        onClose={() => setIssued(null)}
        title="Temporary password created"
        sub="It is shown only once. Copy it now and give it to the person."
        size="sm"
        footer={<Button onClick={() => setIssued(null)}>Done</Button>}
      >
        {issued && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Password reset for {issued.name}</div>
            <div className="rounded-xl border border-line bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Sign-in email</p>
              <p className="mt-0.5 break-all text-sm font-semibold text-ink">{issued.login}</p>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-muted">Temporary password</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <code className="select-all break-all rounded-lg bg-white px-3 py-2 font-mono text-base font-bold text-brand-700 ring-1 ring-line">{issued.temporaryPassword}</code>
                <Button size="sm" variant="soft" onClick={() => void copy(issued.temporaryPassword)}><Copy className="h-3.5 w-3.5" /> Copy</Button>
              </div>
            </div>
            <p className="text-[13px] text-muted">Their old password and every signed-in device stop working now.</p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!dismiss}
        onClose={() => setDismiss(null)}
        onConfirm={() => dismiss && void doDismiss(dismiss)}
        title="Dismiss this request?"
        body={<>The password of <b>{dismiss?.fullName}</b> stays as it is. They can ask again from the sign-in page.</>}
        confirmLabel="Dismiss"
      />
    </>
  );
}
