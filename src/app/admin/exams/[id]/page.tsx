"use client";

import { useParams } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, EmptyState } from "@/components/ui";
import { TestReportView } from "@/components/test-report";
import { TestReviewActions } from "@/components/review";

export default function AdminExamDetail() {
  const { id } = useParams<{ id: string }>();
  const test = useStore((s) => s.tests.find((t) => t.id === id));
  if (!test) return <Card><EmptyState icon={<ClipboardList className="h-6 w-6" />} title="Exam not found" /></Card>;
  return (
    <TestReportView
      test={test}
      crumbs={[{ label: "Admin", href: "/admin" }, { label: "Exams", href: "/admin/exams" }, { label: test.title }]}
      actions={<TestReviewActions test={test} />}
    />
  );
}
