"use client";

import { useParams } from "next/navigation";
import { BookOpen } from "lucide-react";
import { useStore } from "@/lib/store";
import { QuestionForm } from "@/components/question-form";
import { Card, EmptyState } from "@/components/ui";

export default function EditQuestion() {
  const { id } = useParams<{ id: string }>();
  const q = useStore((s) => s.questions.find((x) => x.id === id));
  if (!q) return <Card><EmptyState icon={<BookOpen className="h-6 w-6" />} title="Question not found" /></Card>;
  return <QuestionForm key={q.id} initial={q} />;
}
