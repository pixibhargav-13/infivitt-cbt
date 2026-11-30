"use client";

import { Mail, Phone, School, User } from "lucide-react";
import { useCurrentUser, useLookups, useStore } from "@/lib/store";
import { Avatar, Badge, Card, CardHeader, PageHeader } from "@/components/ui";

export default function Profile() {
  const { student } = useCurrentUser();
  const institute = useStore((s) => s.institute);
  const subjects = useStore((s) => s.subjects);
  const teachers = useStore((s) => s.teachers);
  const { className } = useLookups();
  if (!student) return null;
  const mySubjects = subjects.filter((s) => s.classId === student.classId);
  const classTeacher = teachers.find((t) => t.classTeacherOf === `${student.classId}-${student.section}`);

  return (
    <>
      <PageHeader title="My Profile" crumbs={[{ label: "Student", href: "/student" }, { label: "Profile" }]} />
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-brand-600 to-cyan-brand" />
          <div className="-mt-12 px-6 pb-6 text-center">
            <Avatar name={student.name} tone="cyan" className="mx-auto h-24 w-24 text-2xl ring-4 ring-white" />
            <h2 className="mt-3 text-xl font-extrabold">{student.name}</h2>
            <p className="text-sm text-muted">{className(student.classId)} · Section {student.section}</p>
            <Badge tone="green" className="mt-2" dot>{student.status}</Badge>
          </div>
          <div className="space-y-3 border-t border-line p-6 text-sm">
            <p className="flex items-center gap-2.5"><User className="h-4 w-4 text-muted" /> Roll no. <b>{student.rollNo}</b></p>
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-muted" /> {student.email}</p>
            <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-muted" /> {student.phone}</p>
            <p className="flex items-center gap-2.5"><School className="h-4 w-4 text-muted" /> {institute.name}</p>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Guardian & class" />
            <div className="grid gap-4 p-5 sm:grid-cols-2 text-sm">
              <div><p className="text-xs text-muted">Parent / guardian</p><p className="font-semibold">{student.guardian}</p></div>
              <div><p className="text-xs text-muted">Class teacher</p><p className="font-semibold">{classTeacher?.name ?? "—"}</p></div>
              <div><p className="text-xs text-muted">Academic session</p><p className="font-semibold">{institute.session}</p></div>
              <div><p className="text-xs text-muted">Board</p><p className="font-semibold">{className(student.classId).split(" · ")[1]}</p></div>
            </div>
          </Card>
          <Card>
            <CardHeader title="My subjects" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {mySubjects.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg text-xs font-bold text-white" style={{ background: s.color }}>{s.name.slice(0, 2).toUpperCase()}</span>
                  <div><p className="text-sm font-semibold">{s.name}</p><p className="text-xs text-muted">Code {s.code} · {s.chapters.length} chapters</p></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
