"use client";

import { useParams } from "next/navigation";
import { ClipboardCheck, ClipboardList, Pencil, Rocket } from "lucide-react";
import { testStatus, useStore } from "@/lib/store";
import { useReports } from "@/lib/stats";
import { Button, Card, EmptyState } from "@/components/ui";
import { TestReportView } from "@/components/test-report";
import { toast } from "@/components/toast";

export default function TeacherTestDetail() {
  const { id } = useParams<{ id: string }>();
  const test = useStore((s) => s.tests.find((t) => t.id === id));
  const upsert = useStore((s) => s.upsert);
  const { reports } = useReports();
  if (!test) return <Card><EmptyState icon={<ClipboardList className="h-6 w-6" />} title="Test not found" /></Card>;
  const st = testStatus(test);
  const pending = reports.get(test.id)?.pendingEval ?? 0;

  return (
    <TestReportView
      test={test}
      crumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Test Papers", href: "/teacher/tests" }, { label: test.title }]}
      actions={
        <>
          {pending > 0 && <Button variant="secondary" href={`/teacher/evaluate?test=${test.id}`}><ClipboardCheck className="h-4 w-4" /> Evaluate ({pending})</Button>}
          {(st === "Draft" || st === "Scheduled") && <Button variant="secondary" href={`/teacher/tests/new?edit=${test.id}`}><Pencil className="h-4 w-4" /> Edit</Button>}
          {st === "Draft" && test.review !== "Pending" && (
            <Button onClick={() => { upsert("tests", { ...test, status: "Scheduled" }).then((saved) => { if (saved) toast("Sent to the admin for approval"); }); }}>
              <Rocket className="h-4 w-4" /> {test.review === "Rejected" ? "Send for approval again" : "Send for approval"}
            </Button>
          )}
        </>
      }
    />
  );
}
