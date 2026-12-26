/**
 * Converts between the backend's contract DTOs and the frontend's own types (lib/types.ts), so the
 * screens keep working on the shapes they were built for. Ids are numbers on the wire and strings
 * here; an id that isn't numeric is a client-side temporary id for something not saved yet.
 */
import type {
  AnswerValue, Attempt, Board, ClassLevel, Difficulty, Option, Question, QuestionType, QStatus, Student, Subject,
  Teacher, Test, TestSettings, TestType,
} from "./types";

export const sid = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
export const nid = (s: string | undefined | null) => (s && /^\d+$/.test(s) ? Number(s) : undefined);
export const isServerId = (s: string | undefined | null) => !!s && /^\d+$/.test(s);
export const ADMIN_AUTHOR = "admin";

/* ---------- DTOs (subset of the OpenAPI contracts) ---------- */

export interface BoardDto { id: number; name: string; code: string; description?: string; medium?: string; color?: string }
export interface ClassDto { id: number; boardId: number; name: string; stream?: "Science" | "Commerce" | "Arts"; sections: string[]; semesters: number }
export interface ChapterDto { id?: number; name: string; topics?: string[] }
export interface SubjectDto { id: number; classId: number; name: string; code: string; color?: string; chapters: ChapterDto[]; teacherIds: number[] }
export interface TeacherDto {
  id: number; userId?: number; name: string; email: string; phone?: string; empId: string; qualification?: string;
  subjectIds: number[]; classTeacherOf?: { classId: number; section: string }; status: Teacher["status"]; joinedAt?: string;
}
export interface StudentDto {
  id: number; userId?: number; name: string; rollNo: string; classId: number; section: string; email: string;
  phone?: string; guardian?: string; status: Student["status"];
}
export interface Credential { userId: number; login: string; temporaryPassword?: string }
export interface QuestionDto {
  id: number; subjectId: number; chapterId: number; topic?: string; type: QuestionType; text: string; reason?: string;
  options?: Option[]; correct?: string[]; answerText?: string; numeric?: { value: number; tolerance?: number };
  pairs?: { left: string; right: string }[]; explanation?: string; difficulty: Difficulty; marks: number; negative: number;
  bloom?: Question["bloom"]; tags: string[]; createdBy?: number; createdAt: string;
  reviewStatus?: Question["review"]; reviewNote?: string;
}
export interface TestSectionDto { id?: number; title: string; subjectId: number; questionIds: number[] }
export interface TestDto {
  id: number; title: string; type: TestType; classId: number; sectionsFor: string[]; semester: number;
  sections: TestSectionDto[]; durationMin: number; startAt: string; endAt: string; instructions?: string;
  settings: TestSettings; published: boolean; createdBy?: number; createdAt?: string;
  reviewStatus?: Test["review"]; reviewNote?: string; reviewedByName?: string; submittedAt?: string;
}
export interface AnswerPayload { selected?: string[]; text?: string; matches?: Record<string, number> | null }
export interface AttemptRecordDto {
  id: number; testId: number; studentId: number; startedAt: string; submittedAt?: string; tabSwitches: number;
  answers: { questionId: number; answer?: AnswerPayload; status: QStatus; timeSpentSec: number; manualMarks?: number }[];
}
export interface QuestionStubDto { id: number; type: QuestionType; subjectId?: number; chapterId?: number; marks: number; negative: number }
export interface StudentTestCardDto {
  testId: number; title: string; type: TestType; classId?: number; semester?: number; durationMin: number; startAt: string;
  endAt: string; status: "Draft" | "Scheduled" | "Live" | "Completed"; totalMarks: number; questionCount: number;
  instructions?: string; settings?: TestSettings; attemptState: "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED";
  attemptId?: number; submittedAt?: string; score?: number; percent?: number; pendingEvaluation?: number;
  sections?: { id: number; title: string; subjectId: number; questions: QuestionStubDto[] }[];
}

/* ---------- inbound ---------- */

export const toBoard = (d: BoardDto): Board => ({
  id: sid(d.id), name: d.name, code: d.code, description: d.description ?? "", medium: d.medium ?? "", color: d.color ?? "#0047BA",
});

export const toClass = (d: ClassDto): ClassLevel => ({
  id: sid(d.id), boardId: sid(d.boardId), name: d.name, ...(d.stream ? { stream: d.stream } : {}), sections: d.sections, semesters: d.semesters,
});

export const toSubject = (d: SubjectDto): Subject => ({
  id: sid(d.id), classId: sid(d.classId), name: d.name, code: d.code, color: d.color ?? "#0047BA",
  chapters: d.chapters.map((c) => ({ id: sid(c.id), name: c.name, topics: c.topics ?? [] })),
});

export const toTeacher = (d: TeacherDto): Teacher => ({
  id: sid(d.id), ...(d.userId ? { userId: sid(d.userId) } : {}), name: d.name, email: d.email, phone: d.phone ?? "", empId: d.empId, qualification: d.qualification ?? "",
  subjectIds: d.subjectIds.map(sid),
  ...(d.classTeacherOf ? { classTeacherOf: `${d.classTeacherOf.classId}-${d.classTeacherOf.section}` } : {}),
  status: d.status, joinedAt: d.joinedAt ?? "",
});

export const toStudent = (d: StudentDto): Student => ({
  id: sid(d.id), ...(d.userId ? { userId: sid(d.userId) } : {}), name: d.name, rollNo: d.rollNo, classId: sid(d.classId), section: d.section, email: d.email,
  phone: d.phone ?? "", guardian: d.guardian ?? "", status: d.status,
});

export const toQuestion = (d: QuestionDto): Question => ({
  id: sid(d.id), subjectId: sid(d.subjectId), chapterId: sid(d.chapterId), topic: d.topic ?? "", type: d.type, text: d.text,
  ...(d.reason ? { reason: d.reason } : {}),
  ...(d.options?.length ? { options: d.options } : {}),
  ...(d.correct?.length ? { correct: d.correct } : {}),
  ...(d.answerText ? { answerText: d.answerText } : {}),
  ...(d.numeric ? { numeric: { value: d.numeric.value, tolerance: d.numeric.tolerance ?? 0 } } : {}),
  ...(d.pairs?.length ? { pairs: d.pairs } : {}),
  explanation: d.explanation ?? "", difficulty: d.difficulty, marks: d.marks, negative: d.negative,
  bloom: d.bloom ?? "Understand", tags: d.tags ?? [],
  review: d.reviewStatus ?? "Approved", ...(d.reviewNote ? { reviewNote: d.reviewNote } : {}),
  createdBy: d.createdBy ? sid(d.createdBy) : ADMIN_AUTHOR, createdAt: d.createdAt,
});

export const toTest = (d: TestDto): Test => ({
  id: sid(d.id), title: d.title, type: d.type, classId: sid(d.classId), sectionsFor: d.sectionsFor, semester: d.semester,
  sections: d.sections.map((s) => ({ id: sid(s.id), title: s.title, subjectId: sid(s.subjectId), questionIds: s.questionIds.map(sid) })),
  durationMin: d.durationMin, startAt: d.startAt, endAt: d.endAt, instructions: d.instructions ?? "", settings: d.settings,
  status: d.published ? "Scheduled" : "Draft",
  review: d.reviewStatus ?? "None", ...(d.reviewNote ? { reviewNote: d.reviewNote } : {}),
  ...(d.reviewedByName ? { reviewedBy: d.reviewedByName } : {}), ...(d.submittedAt ? { submittedAt: d.submittedAt } : {}),
  createdBy: d.createdBy ? sid(d.createdBy) : ADMIN_AUTHOR, createdAt: d.createdAt ?? "",
});

/** API answer -> the frontend's AnswerValue (option ids, text, or left index -> right index). */
export function toAnswerValue(p?: AnswerPayload | null): AnswerValue | undefined {
  if (!p) return undefined;
  if (p.selected?.length) return p.selected;
  if (p.matches && Object.keys(p.matches).length) {
    const m: Record<number, number> = {};
    Object.entries(p.matches).forEach(([k, v]) => (m[Number(k)] = v));
    return m;
  }
  if (p.text !== undefined && p.text !== null) return p.text;
  return undefined;
}

export const toAttempt = (d: AttemptRecordDto): Attempt => {
  const a: Attempt = {
    id: sid(d.id), testId: sid(d.testId), studentId: sid(d.studentId), answers: {}, status: {}, timeSpent: {},
    startedAt: d.startedAt, tabSwitches: d.tabSwitches, manualMarks: {},
    ...(d.submittedAt ? { submittedAt: d.submittedAt } : {}),
  };
  for (const r of d.answers) {
    const q = sid(r.questionId);
    const v = toAnswerValue(r.answer);
    if (v !== undefined) a.answers[q] = v;
    a.status[q] = r.status;
    a.timeSpent[q] = r.timeSpentSec;
    if (r.manualMarks !== undefined && r.manualMarks !== null) a.manualMarks[q] = r.manualMarks;
  }
  return a;
};

/** A student's view of a test: the card plus non-sensitive question stubs for the paper pattern. */
export function fromStudentCard(c: StudentTestCardDto, studentId: string, section: string) {
  const test: Test = {
    id: sid(c.testId), title: c.title, type: c.type, classId: sid(c.classId), sectionsFor: [section], semester: c.semester ?? 1,
    sections: (c.sections ?? []).map((s) => ({ id: sid(s.id), title: s.title, subjectId: sid(s.subjectId), questionIds: s.questions.map((q) => sid(q.id)) })),
    durationMin: c.durationMin, startAt: c.startAt, endAt: c.endAt, instructions: c.instructions ?? "",
    settings: c.settings ?? DEFAULT_SETTINGS, status: "Scheduled", createdBy: "", createdAt: "",
  };
  const stubs: Question[] = (c.sections ?? []).flatMap((s) =>
    s.questions.map((q) => ({
      id: sid(q.id), subjectId: sid(q.subjectId ?? s.subjectId), chapterId: sid(q.chapterId), topic: "", type: q.type, text: "",
      explanation: "", difficulty: "Medium" as Difficulty, marks: q.marks, negative: q.negative, bloom: "Understand" as const,
      tags: [], createdBy: "", createdAt: "",
    })),
  );
  const attempt: Attempt | null = c.attemptId
    ? {
        id: sid(c.attemptId), testId: sid(c.testId), studentId, answers: {}, status: {}, timeSpent: {}, startedAt: "",
        tabSwitches: 0, manualMarks: {}, ...(c.submittedAt ? { submittedAt: c.submittedAt } : {}),
      }
    : null;
  return { test, stubs, attempt };
}

export const DEFAULT_SETTINGS: TestSettings = {
  shuffleQuestions: false, shuffleOptions: true, negativeMarking: true, showResult: true, allowSolutions: true,
  fullscreen: true, tabSwitchLimit: 3, calculator: false,
};

/* ---------- outbound ---------- */

const blank = (s?: string) => (s && s.trim() ? s.trim() : undefined);

export const boardRequest = (b: Board) => ({
  name: b.name, code: b.code, description: blank(b.description), medium: blank(b.medium), color: blank(b.color),
});

export const classRequest = (c: ClassLevel) => ({
  boardId: nid(c.boardId), name: c.name, stream: c.stream, sections: c.sections, semesters: c.semesters,
});

export const subjectRequest = (s: Subject) => ({
  classId: nid(s.classId), name: s.name, code: s.code, color: blank(s.color),
  chapters: s.chapters.map((c) => ({ id: nid(c.id), name: c.name, topics: c.topics })),
});

export function teacherRequest(t: Teacher) {
  const ct = t.classTeacherOf;
  const cut = ct ? ct.lastIndexOf("-") : -1;
  return {
    name: t.name, email: t.email, phone: blank(t.phone), empId: blank(t.empId), qualification: blank(t.qualification),
    subjectIds: t.subjectIds.map(nid).filter((x) => x !== undefined),
    classTeacherOf: ct && cut > 0 ? { classId: nid(ct.slice(0, cut)), section: ct.slice(cut + 1) } : undefined,
    status: t.status, joinedAt: t.joinedAt ? t.joinedAt.slice(0, 10) : undefined,
  };
}

export const studentRequest = (s: Student) => ({
  name: s.name, rollNo: s.rollNo, classId: nid(s.classId), section: s.section, email: s.email,
  phone: blank(s.phone), guardian: blank(s.guardian), status: s.status,
});

export const questionRequest = (q: Question) => ({
  subjectId: nid(q.subjectId), chapterId: nid(q.chapterId), topic: blank(q.topic), type: q.type, text: q.text,
  reason: blank(q.reason), options: q.options, correct: q.correct, answerText: blank(q.answerText), numeric: q.numeric,
  pairs: q.pairs, explanation: blank(q.explanation), difficulty: q.difficulty, marks: q.marks, negative: q.negative,
  bloom: q.bloom, tags: q.tags,
});

export const testRequest = (t: Test) => ({
  title: t.title, type: t.type, classId: nid(t.classId), sectionsFor: t.sectionsFor, semester: t.semester,
  sections: t.sections.map((s) => ({ title: s.title, subjectId: nid(s.subjectId), questionIds: s.questionIds.map(nid).filter((x) => x !== undefined) })),
  durationMin: t.durationMin, startAt: new Date(t.startAt).toISOString(), endAt: new Date(t.endAt).toISOString(),
  instructions: t.instructions, settings: t.settings, publish: t.status !== "Draft",
});

/** Frontend AnswerValue -> API answer. */
export function toPayload(v: AnswerValue | undefined): AnswerPayload | undefined {
  if (v === undefined) return undefined;
  if (Array.isArray(v)) return { selected: v };
  if (typeof v === "string") return { text: v };
  const m: Record<string, number> = {};
  Object.entries(v).forEach(([k, x]) => (m[k] = x));
  return { matches: m };
}
