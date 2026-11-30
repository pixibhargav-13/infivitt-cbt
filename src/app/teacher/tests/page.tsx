"use client";

import { FilePlus2 } from "lucide-react";
import { useCurrentUser } from "@/lib/store";
import { Button, PageHeader } from "@/components/ui";
import { TestTable } from "@/components/test-table";

export default function TeacherTests() {
  const { teacher } = useCurrentUser();
  return (
    <>
      <PageHeader
        title="Test Papers"
        sub="Class tests, unit tests, mid-sems and mocks you have created this semester."
        crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Test Papers" }]}
        actions={<Button href="/teacher/tests/new"><FilePlus2 className="h-4 w-4" /> Create test</Button>}
      />
      <TestTable basePath="/teacher/tests" ownerId={teacher?.id} editable />
    </>
  );
}
