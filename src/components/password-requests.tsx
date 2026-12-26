"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KeyRound, Loader2, RefreshCw } from "lucide-react";
import { errorMessage, get, post } from "@/lib/api";
import type { Role } from "@/lib/types";
import { Badge, Button, Card, CardHeader, ConfirmModal, EmptyState, PageHeader, fmtDateTime } from "@/components/ui";
import { showIssuedPassword } from "@/components/account-password";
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
  /** Reset recently and the temporary password not used yet, so a lost one can be replaced. */
  canReissue?: boolean;
}

const ROLE_LABEL = { ADMIN: "Admin", TEACHER: "Teacher", STUDENT: "Student" } as const;

const PATH = "/api/v1/password-reset-requests";
const CHANGED = "password-requests-changed";
const POLL_MS = 20_000;

/** Runs `load` now, every 20 seconds while the tab is visible, and when the user comes back to it. */
function usePolling(load: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const tick = () => { if (!document.hidden) load(); };
    load();
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener(CHANGED, load);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener(CHANGED, load);
    };
  }, [load, enabled]);
}

/** How many people are waiting for a new password (the count in the side menu). */
export function usePendingPasswordRequests(enabled: boolean) {
  const [count, setCount] = useState(0);
  const load = useCallback(() => {
    get<ResetRequest[]>(PATH).then((r) => setCount(r.length)).catch(() => { /* the page itself reports errors */ });
  }, []);
  usePolling(load, enabled);
  return count;
}

/** Forgot-password requests raised from the sign-in page. Admins see everyone's; teachers see their own students'. */
export function PasswordRequests({ role }: { role: Extract<Role, "admin" | "teacher"> }) {
  const [rows, setRows] = useState<ResetRequest[] | null>(null);
  const loaded = useRef(false);
  const [recent, setRecent] = useState<ResetRequest[]>([]);
  const [busy, setBusy] = useState<number | null>(null);
  const [dismiss, setDismiss] = useState<ResetRequest | null>(null);

  const fetchRows = useCallback(async () => {
    const [pending, resolved] = await Promise.all([
      get<ResetRequest[]>(PATH),
      get<ResetRequest[]>(`${PATH}?status=RESOLVED`),
    ]);
    loaded.current = true;
    setRows(pending);
    setRecent(resolved.filter((r) => r.canReissue));
  }, []);

  // A failed background refresh keeps the list on screen; only a first load that fails is reported.
  const poll = useCallback(() => {
    fetchRows().catch((e) => {
      if (loaded.current) return;
      loaded.current = true;
      toast(errorMessage(e), "error");
      setRows([]);
    });
  }, [fetchRows]);
  usePolling(poll);

  const refresh = () => fetchRows().catch((e) => toast(errorMessage(e), "error"));
  const changed = () => window.dispatchEvent(new Event(CHANGED));

  const resolve = async (r: ResetRequest) => {
    setBusy(r.id);
    try {
      const c = await post<{ login: string; temporaryPassword: string }>(`${PATH}/${r.id}/resolve`);
      showIssuedPassword({ name: r.fullName, login: c.login, temporaryPassword: c.temporaryPassword });
      changed();
    } catch (e) {
      toast(errorMessage(e), "error");
      changed(); // someone else may have answered it already
    } finally {
      setBusy(null);
    }
  };

  const doDismiss = async (r: ResetRequest) => {
    try {
      await post(`${PATH}/${r.id}/dismiss`);
      toast("Request dismissed");
      changed();
    } catch (e) {
      toast(errorMessage(e), "error");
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
        actions={<Button variant="secondary" onClick={() => void refresh()}><RefreshCw className="h-4 w-4" /> Refresh</Button>}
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

      {recent.length > 0 && (
        <Card className="mt-6 overflow-hidden">
          <CardHeader
            title="Reset, not signed in yet"
            sub="Forgot to copy or share the password? Create another one here. The person doesn't need to ask again."
          />
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Name</th><th>Email</th><th>Reset</th><th>By</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-ink">{r.fullName}</td>
                    <td className="text-muted">{r.email}</td>
                    <td className="whitespace-nowrap text-muted">{r.resolvedAt ? fmtDateTime(r.resolvedAt) : "-"}</td>
                    <td className="text-muted">{r.resolvedBy ?? "-"}</td>
                    <td>
                      <div className="flex justify-end">
                        <Button size="sm" variant="secondary" onClick={() => void resolve(r)} disabled={busy === r.id}>
                          {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />} New password
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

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
