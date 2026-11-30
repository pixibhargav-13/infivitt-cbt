"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { testStatus, useCurrentUser, useStore } from "@/lib/store";
import { ExamCard } from "@/components/exam-card";
import { Card, EmptyState, PageHeader, Tabs } from "@/components/ui";

export default function MyExams() {
  const { student } = useCurrentUser();
  const tests = useStore((s) => s.tests);
  const attempts = useStore((s) => s.attempts);
  const [tab, setTab] = useState<"live" | "upcoming" | "past">("live");
  if (!student) return null;

  const mine = tests.filter((t) => t.status !== "Draft" && t.classId === student.classId && t.sectionsFor.includes(student.section));
  const att = (id: string) => attempts.find((a) => a.testId === id && a.studentId === student.id);
  const groups = {
    live: mine.filter((t) => testStatus(t) === "Live" && !att(t.id)?.submittedAt),
    upcoming: mine.filter((t) => testStatus(t) === "Scheduled").sort((a, b) => a.startAt.localeCompare(b.startAt)),
    past: mine.filter((t) => testStatus(t) === "Completed" || att(t.id)?.submittedAt).sort((a, b) => b.startAt.localeCompare(a.startAt)),
  };
  const list = groups[tab];

  return (
    <>
      <PageHeader title="My Exams" sub="Tests assigned to your class and section." crumbs={[{ label: "Student", href: "/student" }, { label: "My Exams" }]} />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "live", label: "Live now", count: groups.live.length },
          { value: "upcoming", label: "Upcoming", count: groups.upcoming.length },
          { value: "past", label: "Completed", count: groups.past.length },
        ]}
      />
      {list.length === 0 ? (
        <Card><EmptyState icon={<FileText className="h-6 w-6" />} title={tab === "live" ? "No live exams right now" : tab === "upcoming" ? "Nothing scheduled" : "No completed exams yet"} /></Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => <ExamCard key={t.id} test={t} attempt={att(t.id)} />)}
        </div>
      )}
    </>
  );
}
