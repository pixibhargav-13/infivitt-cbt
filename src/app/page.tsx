"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpenCheck, CheckCircle2, GraduationCap, Loader2, Lock, Mail, ShieldCheck, Sparkles, Timer, UserRound, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { errorMessage, post } from "@/lib/api";
import type { Role } from "@/lib/types";
import { LogoFull, LogoMark } from "@/components/logo";
import { Button, Field, Input, Modal, cx } from "@/components/ui";
import { toast } from "@/components/toast";

const ROLES: { role: Role; title: string; desc: string; icon: typeof Users }[] = [
  { role: "admin", title: "Admin", desc: "Boards, classes, teachers & students", icon: ShieldCheck },
  { role: "teacher", title: "Teacher", desc: "Question bank & test papers", icon: UserRound },
  { role: "student", title: "Student", desc: "Write exams & view results", icon: GraduationCap },
];

export default function Login() {
  const router = useRouter();
  const signIn = useStore((s) => s.signIn);
  const [role, setRole] = useState<Role>("teacher");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const signedInAs = useStore((s) => s.session.role);

  useEffect(() => {
    if (signedInAs) router.replace(`/${signedInAs}`);
  }, [signedInAs, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return toast("Enter your email and password", "error");
    setBusy(true);
    try {
      const r = await signIn(email, password, role, remember);
      router.push(`/${r}`);
    } catch (err) {
      toast(errorMessage(err), "error");
      setBusy(false);
    }
  };

  const roleTitle = ROLES.find((r) => r.role === role)?.title ?? "";
  // Admins have nobody above them to reset a password; teachers ask the office, students their teacher.
  const helper = role === "student" ? "your teacher or the school office" : "the school office";

  const openForgot = () => {
    setForgotEmail(email.trim());
    setForgotSent(false);
    setForgot(true);
  };

  const sendForgot = async () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(forgotEmail.trim())) return toast("Enter the email you sign in with", "error");
    setForgotBusy(true);
    try {
      await post("/api/v1/auth/forgot-password", { login: forgotEmail.trim(), role: role.toUpperCase() }, { anonymous: true });
      setForgotSent(true);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* brand panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-12 text-white lg:flex lg:flex-col">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-cyan-brand/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-sky-brand/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-lg"><LogoMark className="h-8 w-8" /></span>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">Infivitt</div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-sky-brand">CBT Platform</div>
          </div>
        </div>
        <div className="relative mt-auto max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-100 ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" /> Built for CBSE, ICSE & State Boards
          </span>
          <h1 className="mt-5 text-[42px] font-extrabold leading-[1.1] tracking-tight">
            One question bank.<br />Every test of the <span className="text-sky-brand">semester.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-100">
            Teachers build a chapter-wise question bank once, then assemble unit tests, mid-sems and mock exams in minutes. Students write them on a real computer-based test interface.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: BookOpenCheck, k: "9", v: "Question types" },
              { icon: Timer, k: "Live", v: "Timed CBT exams" },
              { icon: ShieldCheck, k: "Auto", v: "Grading & reports" },
            ].map((s) => (
              <div key={s.v} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                <s.icon className="h-5 w-5 text-sky-brand" />
                <div className="mt-3 text-xl font-extrabold">{s.k}</div>
                <div className="text-xs text-brand-100">{s.v}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative mt-10 text-xs text-brand-200">© 2026 Infivitt Technologies · Demo build</p>
      </div>

      {/* form */}
      <div className="flex items-center justify-center bg-white px-5 py-10 sm:px-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <LogoFull className="h-9 w-auto" />
          <h2 className="mt-8 text-[26px] font-extrabold tracking-tight text-ink">Welcome back</h2>
          <p className="mt-1 text-sm text-muted">Choose your portal and sign in.</p>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r.role}
                onClick={() => setRole(r.role)}
                className={cx(
                  "rounded-2xl border p-3.5 text-left transition",
                  role === r.role ? "border-brand-600 bg-brand-50 ring-4 ring-brand-100" : "border-line hover:border-brand-300",
                )}
              >
                <span className={cx("grid h-9 w-9 place-items-center rounded-xl", role === r.role ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>
                  <r.icon className="h-[18px] w-[18px]" />
                </span>
                <div className="mt-2.5 text-sm font-bold text-ink">{r.title}</div>
                <div className="mt-0.5 hidden text-[11px] leading-snug text-muted sm:block">{r.desc}</div>
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            <Field label="Email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu.in" className="pl-9" />
              </div>
            </Field>
            <Field label="Password">
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className="pl-9" />
              </div>
            </Field>
            <div className="flex items-center justify-between text-[13px]">
              <label className="flex items-center gap-2 text-muted"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-brand-600" /> Keep me signed in</label>
              <button type="button" onClick={openForgot} className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">Forgot password?</button>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign in as {ROLES.find((r) => r.role === role)?.title} {busy ? null : <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>

          <div className="mt-8 rounded-xl bg-slate-50 px-4 py-3 text-xs text-muted">
            Use the email and password given by your school. First time? Your teacher or the office has your temporary password.
          </div>
        </form>
      </div>

      <Modal
        open={forgot}
        onClose={() => setForgot(false)}
        title="Forgot password"
        sub={forgotSent ? undefined : `Ask for a new ${roleTitle.toLowerCase()} password. No email is sent.`}
        size="sm"
        footer={forgotSent ? (
          <Button onClick={() => setForgot(false)}>Back to sign in</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setForgot(false)}>Cancel</Button>
            <Button onClick={() => void sendForgot()} disabled={forgotBusy}>{forgotBusy && <Loader2 className="h-4 w-4 animate-spin" />} Send request</Button>
          </>
        )}
      >
        {forgotSent ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-emerald-700"><CheckCircle2 className="h-5 w-5" /> Request sent</div>
            <p className="text-muted">
              If <b className="text-ink">{forgotEmail.trim()}</b> is a {roleTitle.toLowerCase()} account, {helper} can now see your request.
              They will give you a temporary password. Sign in with it, then change it from the menu at the top right.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Your sign-in email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input type="email" autoComplete="username" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void sendForgot(); } }} placeholder="you@school.edu.in" className="pl-9" autoFocus />
              </div>
            </Field>
            <p className="text-[13px] text-muted">Your request goes to {helper}. They reset your password and give you a temporary one.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
