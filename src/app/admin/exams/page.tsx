"use client";

import { PageHeader } from "@/components/ui";
import { TestTable } from "@/components/test-table";

export default function AdminExams() {
  return (
    <>
      <PageHeader title="Exams" sub="Every test paper created by teachers across boards and classes." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Exams" }]} />
      <TestTable basePath="/admin/exams" />
    </>
  );
}
