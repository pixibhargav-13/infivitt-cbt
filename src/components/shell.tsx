"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bell, BookOpen, BookOpenCheck, ChartColumn, ClipboardCheck, ClipboardList, FilePlus2, FileSpreadsheet, FileText,
  GraduationCap, KeyRound, Landmark, LayoutDashboard, Layers, LibraryBig, LogOut, Menu, PenLine, Settings, TrendingUp, Trophy,
  UserRound, Users, X, ChevronDown,
} from "lucide-react";
import { useCurrentUser, useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { LogoLockup } from "./logo";
import { Avatar, cx } from "./ui";
import { ChangePasswordModal } from "./change-password";
import { usePendingPasswordRequests } from "./password-requests";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
type NavGroup = { title?: string; items: NavItem[] };

const NAV: Record<Role, NavGroup[]> = {
  admin: [
    { items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
    {
      title: "Academics",
      items: [
        { href: "/admin/boards", label: "Boards", icon: Landmark },
        { href: "/admin/classes", label: "Classes & Sections", icon: Layers },
        { href: "/admin/subjects", label: "Subjects & Syllabus", icon: LibraryBig },
      ],
    },
    {
      title: "People",
      items: [
        { href: "/admin/teachers", label: "Teachers", icon: UserRound },
        { href: "/admin/students", label: "Students", icon: Users },
        { href: "/admin/password-requests", label: "Password Requests", icon: KeyRound },
      ],
    },
    {
      title: "Assessment",
      items: [
        { href: "/admin/approvals", label: "Approvals", icon: ClipboardCheck },
        { href: "/admin/exams", label: "Exams", icon: ClipboardList },
        { href: "/admin/results", label: "Results & Reports", icon: ChartColumn },
      ],
    },
    { items: [{ href: "/admin/settings", label: "Settings", icon: Settings }] },
  ],
  teacher: [
    { items: [{ href: "/teacher", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
    {
      title: "Question Bank",
      items: [
        { href: "/teacher/questions", label: "All Questions", icon: BookOpen, exact: true },
        { href: "/teacher/questions/new", label: "Add Question", icon: PenLine },
        { href: "/teacher/questions/bulk", label: "Bulk Upload", icon: FileSpreadsheet },
      ],
    },
    {
      title: "Tests",
      items: [
        { href: "/teacher/tests", label: "Test Papers", icon: ClipboardList, exact: true },
        { href: "/teacher/tests/new", label: "Create Test", icon: FilePlus2 },
        { href: "/teacher/evaluate", label: "Evaluation", icon: ClipboardCheck },
      ],
    },
    {
      title: "Classroom",
      items: [
        { href: "/teacher/syllabus", label: "My Syllabus", icon: BookOpenCheck },
        { href: "/teacher/password-requests", label: "Password Requests", icon: KeyRound },
      ],
    },
  ],
  student: [
    { items: [{ href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true }] },
    {
      title: "Exams",
      items: [
        { href: "/student/exams", label: "My Exams", icon: FileText },
        { href: "/student/results", label: "Results", icon: Trophy },
        { href: "/student/performance", label: "Performance", icon: TrendingUp },
      ],
    },
    { items: [{ href: "/student/profile", label: "My Profile", icon: GraduationCap }] },
  ],
};

const ROLE_LABEL: Record<Role, string> = { admin: "Admin Portal", teacher: "Teacher Portal", student: "Student Portal" };

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useStore((s) => s.session);
  const logout = useStore((s) => s.logout);
  const subjects = useStore((s) => s.subjects);
  const institute = useStore((s) => s.institute);
  const ready = useStore((s) => s.ready);
  const user = useCurrentUser();
  const pendingResets = usePendingPasswordRequests(session.role === role && role !== "student");
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [changePw, setChangePw] = useState(false);

  useEffect(() => {
    if (session.role !== role) router.replace("/");
  }, [session.role, role, router]);

  // close drawers when the route changes
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
    setMenu(false);
  }

  if (session.role !== role) return null;

  const name = user.role === "teacher" ? user.teacher?.name ?? "Teacher" : user.role === "student" ? user.student?.name ?? "Student" : session.name ?? "Administrator";
  const firstSubject = subjects.find((s) => s.id === (user.role === "teacher" ? user.teacher?.subjectIds[0] : ""));
  const subtitle = user.role === "teacher" ? `${firstSubject?.name ?? "Teacher"} · ${user.teacher?.empId ?? ""}` :user.role === "student" ? `Roll ${user.student?.rollNo ?? ""}` : "Principal · Super Admin";

  const isActive = (it: NavItem) => (it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/"));

  const signOut = () => {
    logout();
    router.replace("/");
  };

  const sidebar = (
    <aside className="flex h-full w-[264px] flex-col border-r border-line bg-white">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href={`/${role}`}><LogoLockup sub={ROLE_LABEL[role]} /></Link>
        <button className="lg:hidden text-muted" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <nav className="thin-scroll flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2">
        {NAV[role].map((g, gi) => (
          <div key={gi}>
            {g.title && <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">{g.title}</p>}
            <div className="space-y-0.5">
              {g.items.map((it) => {
                const Icon = it.icon;
                const active = isActive(it);
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    className={cx(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition",
                      active ? "bg-brand-600 text-white shadow-md shadow-brand-600/25" : "text-slate-600 hover:bg-brand-50 hover:text-brand-700",
                    )}
                  >
                    <Icon className={cx("h-[18px] w-[18px]", active ? "text-white" : "text-slate-400 group-hover:text-brand-600")} />
                    {it.label}
                    {it.href.endsWith("/password-requests") && pendingResets > 0 && (
                      <span className={cx("ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold", active ? "bg-white text-brand-700" : "bg-red-600 text-white")} aria-label={`${pendingResets} waiting`}>{pendingResets}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-4 text-white">
        <p className="text-[13px] font-bold">{institute.name || "Infivitt CBT"}</p>
        <p className="mt-0.5 text-xs text-brand-100">Signed in as {session.email ?? name}.</p>
        <button onClick={signOut} className="mt-3 flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25">
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen">
      <div className="no-print sticky top-0 hidden h-screen lg:block">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-brand-900/40" onClick={() => setOpen(false)} />
          <div className="relative h-full w-fit">{sidebar}</div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
          <button className="lg:hidden text-muted" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="hidden text-sm text-muted sm:block">
            <span className="font-semibold text-ink">{institute.name}</span>{institute.session ? ` · Session ${institute.session}` : ""}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button className="relative grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-700" aria-label="Notifications">
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-cyan-brand ring-2 ring-white" />
            </button>
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 hover:bg-slate-50">
                <Avatar name={name} />
                <div className="hidden text-left leading-tight sm:block">
                  <div className="text-[13px] font-bold text-ink">{name}</div>
                  <div className="text-[11px] text-muted">{subtitle}</div>
                </div>
                <ChevronDown className="h-4 w-4 text-muted" />
              </button>
              {menu && (
                <div className="animate-fade-up absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
                  {role === "student" && <Link href="/student/profile" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50"><GraduationCap className="h-4 w-4 text-muted" /> My profile</Link>}
                  <button onClick={() => { setMenu(false); setChangePw(true); }} className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50"><KeyRound className="h-4 w-4 text-muted" /> Change password</button>
                  <button onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="animate-fade-up mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {ready ? children : (
            <div className="grid min-h-[50vh] place-items-center text-sm text-muted" role="status">
              <div className="flex items-center gap-3">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                Loading your school data…
              </div>
            </div>
          )}
        </main>
      </div>
      <ChangePasswordModal open={changePw} onClose={() => setChangePw(false)} onChanged={signOut} />
    </div>
  );
}
