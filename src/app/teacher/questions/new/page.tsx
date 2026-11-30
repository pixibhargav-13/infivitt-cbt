"use client";

import { useSearchParams } from "next/navigation";
import { QuestionForm } from "@/components/question-form";

export default function NewQuestion() {
  const p = useSearchParams();
  return <QuestionForm prefill={{ subjectId: p.get("subject") ?? undefined, chapterId: p.get("chapter") ?? undefined }} />;
}
