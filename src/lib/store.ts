"use client";

import { create } from "zustand";
import { useMemo } from "react";
import type { Attempt, Board, ClassLevel, Question, Role, Student, Subject, Teacher, Test, TestStatus } from "./types";
import { ApiError, authTokens, del, errorMessage, get, getAll, post, put } from "./api";
import {
  type AttemptRecordDto, type BoardDto, type ClassDto, type Credential, type QuestionDto, type StudentDto,
  type StudentTestCardDto, type SubjectDto, type TeacherDto, type TestDto,
  boardRequest, classRequest, fromStudentCard, isServerId, nid, questionRequest, sid, studentRequest, subjectRequest,
  teacherRequest, testRequest, toAttempt, toBoard, toClass, toQuestion, toStudent, toSubject, toTeacher, toTest,
} from "./adapters";
import { showIssuedPassword } from "@/components/account-password";
import { toast } from "@/components/toast";

export interface Collections {
  boards: Board[];
  classes: ClassLevel[];
  subjects: Subject[];
  teachers: Teacher[];
  students: Student[];
  questions: Question[];
  tests: Test[];
  attempts: Attempt[];
}

type Key = keyof Collections;
type Item<K extends Key> = Collections[K][number];

export interface Institute {
  name: string;
  city: string;
  code: string;
  session: string;
}

export interface Session {
  role: Role | null;
  /** teacher id / student id for those roles; "admin-<userId>" for admins. */
  userId: string | null;
  name?: string;
  email?: string;
}

interface State extends Collections {
  session: Session;
  institute: Institute;
  /** True while the first load after sign-in is running. */
  loading: boolean;
  /**
   * True once the signed-in user's data has loaded. Screens seed their pickers and forms from the
   * store when they mount, so the shell only mounts them after this.
   */
  ready: boolean;
  signIn: (email: string, password: string, role: Role, remember: boolean) => Promise<Role>;
  logout: () => void;
  bootstrap: () => Promise<void>;
  hydrate: () => Promise<void>;
  refresh: (key: Key) => Promise<void>;
  upsert: <K extends Key>(key: K, item: Item<K>) => Promise<Item<K> | undefined>;
  upsertMany: <K extends Key>(key: K, items: Item<K>[]) => Promise<void>;
  remove: <K extends Key>(key: K, ids: string[]) => Promise<void>;
  setInstitute: (v: Institute) => Promise<boolean>;
}

const EMPTY: Collections = { boards: [], classes: [], subjects: [], teachers: [], students: [], questions: [], tests: [], attempts: [] };
const NO_INSTITUTE: Institute = { name: "", city: "", code: "", session: "" };

/* ---------- write queue & temporary ids ---------- */

// Writes run one at a time, in the order the user made them, so a chapter added right after a
// subject was created is sent after the subject exists.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const p = queue.then(job, job);
  queue = p.catch(() => undefined);
  return p;
}

// Client-made ids ("q-lx3f9a") -> server ids, recorded as saves come back, applied to every later
// request that still refers to the temporary id.
const idMap = new Map<string, string>();
const real = (id: string) => idMap.get(id) ?? id;
const realAll = (ids: string[]) => ids.map(real);

function remap<K extends Key>(key: K, item: Item<K>): Item<K> {
  const x = { ...(item as object) } as Record<string, unknown>;
  for (const f of ["id", "boardId", "classId", "subjectId", "chapterId", "testId", "studentId"]) {
    if (typeof x[f] === "string") x[f] = real(x[f] as string);
  }
  if (Array.isArray(x.subjectIds)) x.subjectIds = realAll(x.subjectIds as string[]);
  if (key === "subjects") x.chapters = (x.chapters as Subject["chapters"]).map((c) => ({ ...c, id: real(c.id) }));
  if (key === "tests") {
    x.sections = (x.sections as Test["sections"]).map((s) => ({ ...s, subjectId: real(s.subjectId), questionIds: realAll(s.questionIds) }));
  }
  if (key === "teachers" && typeof x.classTeacherOf === "string") {
    const ct = x.classTeacherOf as string;
    const cut = ct.lastIndexOf("-");
    x.classTeacherOf = `${real(ct.slice(0, cut))}-${ct.slice(cut + 1)}`;
  }
  return x as unknown as Item<K>;
}

function showCredential(name: string, c?: Credential) {
  if (c?.temporaryPassword) {
    showIssuedPassword({ name, login: c.login, temporaryPassword: c.temporaryPassword });
  }
}

function downloadCredentials(creds: Credential[]) {
  if (!creds.some((c) => c.temporaryPassword)) return;
  const rows = [["Login", "Temporary password"], ...creds.filter((c) => c.temporaryPassword).map((c) => [c.login, c.temporaryPassword!])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
  a.download = "student-credentials.csv";
  a.click();
}

/* ---------- loaders ---------- */

const isStaff = (r: Role | null) => r === "admin" || r === "teacher";

async function loadStudentView(studentId: string) {
  const me = toStudent(await get<StudentDto>(`/api/v1/students/${studentId}`));
  const cards = await get<StudentTestCardDto[]>("/api/v1/student/tests");
  const tests: Test[] = [];
  const questions: Question[] = [];
  const attempts: Attempt[] = [];
  for (const c of cards) {
    const v = fromStudentCard(c, me.id, me.section);
    tests.push(v.test);
    questions.push(...v.stubs);
    if (v.attempt) attempts.push(v.attempt);
  }
  return { students: [me], tests, questions, attempts };
}

const LOADERS: Record<Key, () => Promise<unknown[]>> = {
  boards: () => get<BoardDto[]>("/api/v1/boards").then((l) => l.map(toBoard)),
  classes: () => get<ClassDto[]>("/api/v1/classes").then((l) => l.map(toClass)),
  subjects: () => get<SubjectDto[]>("/api/v1/subjects").then((l) => l.map(toSubject)),
  teachers: () => get<TeacherDto[]>("/api/v1/teachers").then((l) => l.map(toTeacher)),
  students: () => getAll<StudentDto>("/api/v1/students").then((l) => l.map(toStudent)),
  questions: () => getAll<QuestionDto>("/api/v1/questions").then((l) => l.map(toQuestion)),
  tests: () => get<TestDto[]>("/api/v1/tests").then((l) => l.map(toTest)),
  attempts: () => get<AttemptRecordDto[]>("/api/v1/attempts").then((l) => l.map(toAttempt)),
};

function sessionFrom(me: { id: number; email: string; fullName: string; role: "ADMIN" | "TEACHER" | "STUDENT"; teacherId?: number; studentId?: number }): Session {
  const role = me.role.toLowerCase() as Role;
  const userId = role === "teacher" ? sid(me.teacherId) : role === "student" ? sid(me.studentId) : `admin-${me.id}`;
  return { role, userId, name: me.fullName, email: me.email };
}

/* ---------- store ---------- */

let booting: Promise<void> | null = null;

export const useStore = create<State>()((set, getState) => {
  const replace = <K extends Key>(key: K, matchId: string, next: Item<K>) =>
    set((s) => ({ [key]: (s[key] as Item<K>[]).map((x) => (x.id === matchId ? next : x)) }) as Partial<State>);

  /** A failed write: say why, then reload that collection so the screen shows what's really saved. */
  const failed = async (key: Key, e: unknown) => {
    if (!(e instanceof ApiError && e.status === 401)) toast(errorMessage(e), "error");
    try {
      await getState().refresh(key);
    } catch {
      /* already reported */
    }
  };

  async function send<K extends Key>(key: K, item: Item<K>, prev: Item<K> | undefined): Promise<Item<K> | undefined> {
    const tempId = item.id;
    const it = remap(key, item);
    const isNew = !isServerId(it.id);
    const path = (base: string) => (isNew ? base : `${base}/${it.id}`);
    const write = <T,>(base: string, body: unknown) => (isNew ? post<T>(base, body) : put<T>(path(base), body));
    let saved: Item<K> | undefined;
    switch (key) {
      case "boards":
        saved = toBoard(await write<BoardDto>("/api/v1/boards", boardRequest(it as Board))) as Item<K>;
        break;
      case "classes":
        saved = toClass(await write<ClassDto>("/api/v1/classes", classRequest(it as ClassLevel))) as Item<K>;
        break;
      case "subjects": {
        const subj = it as Subject;
        const res = toSubject(await write<SubjectDto>("/api/v1/subjects", subjectRequest(subj)));
        // New chapters come back with server ids, in the same order they were sent.
        subj.chapters.forEach((c, i) => {
          const r = res.chapters[i];
          if (r && !isServerId(c.id)) idMap.set((item as Subject).chapters[i].id, r.id);
        });
        saved = res as Item<K>;
        break;
      }
      case "teachers": {
        if (isNew) {
          const res = await post<{ teacher: TeacherDto; credential?: Credential }>("/api/v1/teachers", teacherRequest(it as Teacher));
          showCredential(res.teacher.name, res.credential);
          saved = toTeacher(res.teacher) as Item<K>;
        } else saved = toTeacher(await put<TeacherDto>(path("/api/v1/teachers"), teacherRequest(it as Teacher))) as Item<K>;
        break;
      }
      case "students": {
        if (isNew) {
          const res = await post<{ student: StudentDto; credential?: Credential }>("/api/v1/students", studentRequest(it as Student));
          showCredential(res.student.name, res.credential);
          saved = toStudent(res.student) as Item<K>;
        } else saved = toStudent(await put<StudentDto>(path("/api/v1/students"), studentRequest(it as Student))) as Item<K>;
        break;
      }
      case "questions":
        saved = toQuestion(await write<QuestionDto>("/api/v1/questions", questionRequest(it as Question))) as Item<K>;
        break;
      case "tests": {
        const t = it as Test;
        const wasPublished = prev && (prev as Test).status !== "Draft";
        if (!isNew && wasPublished && t.status === "Draft") await post(`/api/v1/tests/${t.id}/unpublish`);
        saved = toTest(await write<TestDto>("/api/v1/tests", testRequest(t))) as Item<K>;
        break;
      }
      case "attempts": {
        // The only attempt edit staff make is awarding marks to SHORT / LONG answers.
        const a = it as Attempt;
        const before = (prev as Attempt | undefined)?.manualMarks ?? {};
        for (const [qid, marks] of Object.entries(a.manualMarks)) {
          if (before[qid] !== marks) await put(`/api/v1/attempts/${a.id}/questions/${real(qid)}/marks`, { marks });
        }
        const fresh = await get<AttemptRecordDto[]>(`/api/v1/attempts?testId=${nid(a.testId)}`);
        const mine = fresh.find((x) => sid(x.id) === a.id);
        saved = (mine ? toAttempt(mine) : a) as Item<K>;
        break;
      }
    }
    if (saved) {
      if (tempId !== saved.id) idMap.set(tempId, saved.id);
      replace(key, tempId, saved);
    }
    return saved;
  }

  return {
    ...EMPTY,
    session: { role: null, userId: null },
    institute: NO_INSTITUTE,
    loading: false,
    ready: false,

    async signIn(email, password, role, remember) {
      const res = await post<{ accessToken: string; refreshToken: string; user: Parameters<typeof sessionFrom>[0] }>(
        "/api/v1/auth/login",
        { login: email.trim(), password, role: role.toUpperCase() },
        { anonymous: true },
      );
      authTokens.set({ accessToken: res.accessToken, refreshToken: res.refreshToken }, remember);
      set({ session: sessionFrom(res.user) });
      await getState().hydrate();
      return getState().session.role!;
    },

    logout() {
      const refreshToken = authTokens.refreshToken();
      if (refreshToken) post("/api/v1/auth/logout", { refreshToken }, { anonymous: true, keepalive: true }).catch(() => undefined);
      authTokens.set(null);
      idMap.clear();
      set({ ...EMPTY, session: { role: null, userId: null }, institute: NO_INSTITUTE, ready: false });
    },

    bootstrap() {
      // Once per page load, however many times it is asked for (React dev mode mounts twice).
      booting ??= (async () => {
        authTokens.onExpired(() => set({ ...EMPTY, session: { role: null, userId: null }, ready: false }));
        if (!authTokens.has()) return;
        try {
          const me = await get<Parameters<typeof sessionFrom>[0]>("/api/v1/auth/me");
          set({ session: sessionFrom(me) });
          await getState().hydrate();
        } catch {
          authTokens.set(null);
          set({ ...EMPTY, session: { role: null, userId: null }, ready: false });
        }
      })();
      return booting;
    },

    async hydrate() {
      const { session } = getState();
      if (!session.role) return;
      set({ loading: true });
      try {
        const common = await Promise.all([
          get<Institute>("/api/v1/institute"),
          LOADERS.boards(),
          LOADERS.classes(),
          LOADERS.subjects(),
          LOADERS.teachers(),
        ]);
        const [institute, boards, classes, subjects, teachers] = common as [Institute, Board[], ClassLevel[], Subject[], Teacher[]];
        if (isStaff(session.role)) {
          const [students, questions, tests, attempts] = await Promise.all([
            LOADERS.students(), LOADERS.questions(), LOADERS.tests(), LOADERS.attempts(),
          ]);
          set({
            institute: { ...NO_INSTITUTE, ...institute }, boards, classes, subjects, teachers,
            students: students as Student[], questions: questions as Question[], tests: tests as Test[], attempts: attempts as Attempt[],
          });
        } else {
          const view = await loadStudentView(session.userId!);
          set({ institute: { ...NO_INSTITUTE, ...institute }, boards, classes, subjects, teachers, ...view });
        }
        set({ ready: true });
      } finally {
        set({ loading: false });
      }
    },

    async refresh(key) {
      const { session } = getState();
      if (session.role === "student" && (key === "tests" || key === "questions" || key === "attempts" || key === "students")) {
        set(await loadStudentView(session.userId!));
        return;
      }
      const list = await LOADERS[key]();
      set({ [key]: list } as Partial<State>);
    },

    upsert(key, item) {
      const prev = (getState()[key] as Item<typeof key>[]).find((x) => x.id === item.id);
      // Show the change at once; the server's version replaces it when the save returns.
      set((s) => {
        const list = s[key] as Item<typeof key>[];
        const exists = list.some((x) => x.id === item.id);
        return { [key]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list] } as Partial<State>;
      });
      return enqueue(() => send(key, item, prev)).catch(async (e) => {
        await failed(key, e);
        return undefined;
      });
    },

    upsertMany(key, items) {
      if (key === "students") {
        set((s) => ({ students: [...(items as Student[]), ...s.students] }));
        return enqueue(async () => {
          const res = await post<{ created: number; updated: number; errors: { row: number; message: string }[]; credentials: Credential[] }>(
            "/api/v1/students/import",
            { rows: (items as Student[]).map((s) => studentRequest(remap("students", s))) },
          );
          if (res.errors.length) toast(`${res.errors.length} row(s) skipped — row ${res.errors[0].row}: ${res.errors[0].message}`, "error", 10000);
          downloadCredentials(res.credentials);
          await getState().refresh("students");
        }).catch((e) => failed(key, e));
      }
      if (key === "questions") {
        set((s) => ({ questions: [...(items as Question[]), ...s.questions] }));
        return enqueue(async () => {
          const res = await post<{ created: number; errors: { row: number; message: string }[] }>("/api/v1/questions/import", {
            questions: (items as Question[]).map((q) => questionRequest(remap("questions", q))),
          });
          if (res.errors.length) toast(`${res.errors.length} question(s) skipped — row ${res.errors[0].row}: ${res.errors[0].message}`, "error", 10000);
          await getState().refresh("questions");
        }).catch((e) => failed(key, e));
      }
      return Promise.all(items.map((it) => getState().upsert(key, it))).then(() => undefined);
    },

    remove(key, ids) {
      set((s) => ({ [key]: (s[key] as Item<typeof key>[]).filter((x) => !ids.includes(x.id)) }) as Partial<State>);
      return enqueue(async () => {
        const serverIds = ids.map(real).filter(isServerId);
        if (!serverIds.length) return;
        if (key === "students") await post("/api/v1/students/bulk-delete", { ids: serverIds.map(Number) });
        else if (key === "questions") await post("/api/v1/questions/bulk-delete", { ids: serverIds.map(Number) });
        else {
          const base = { boards: "boards", classes: "classes", subjects: "subjects", teachers: "teachers", tests: "tests" }[key as string];
          if (!base) return;
          for (const id of serverIds) await del(`/api/v1/${base}/${id}`);
          if (key === "tests") set((s) => ({ attempts: s.attempts.filter((a) => !serverIds.includes(a.testId)) }));
        }
      }).catch((e) => failed(key, e));
    },

    setInstitute(v) {
      set({ institute: v });
      return enqueue(async () => {
        const res = await put<Institute>("/api/v1/institute", v);
        set({ institute: { ...NO_INSTITUTE, ...res } });
        return true;
      }).catch((e) => {
        toast(errorMessage(e), "error");
        return false;
      });
    },
  };
});

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function testStatus(t: Test, now = Date.now()): TestStatus {
  if (t.status === "Draft") return "Draft";
  const s = new Date(t.startAt).getTime();
  const e = new Date(t.endAt).getTime();
  if (now < s) return "Scheduled";
  if (now > e) return "Completed";
  return "Live";
}

/** Id → entity lookups shared by most screens. */
export function useLookups() {
  const boards = useStore((s) => s.boards);
  const classes = useStore((s) => s.classes);
  const subjects = useStore((s) => s.subjects);
  const teachers = useStore((s) => s.teachers);
  const students = useStore((s) => s.students);
  const questions = useStore((s) => s.questions);
  return useMemo(() => {
    const board = new Map(boards.map((b) => [b.id, b]));
    const cls = new Map(classes.map((c) => [c.id, c]));
    const subject = new Map(subjects.map((x) => [x.id, x]));
    const teacher = new Map(teachers.map((x) => [x.id, x]));
    const student = new Map(students.map((x) => [x.id, x]));
    const question = new Map(questions.map((x) => [x.id, x]));
    const chapter = new Map(subjects.flatMap((x) => x.chapters.map((c) => [c.id, c] as const)));
    const className = (id: string) => {
      const c = cls.get(id);
      if (!c) return "—";
      const b = board.get(c.boardId);
      return `${c.name}${c.stream ? ` ${c.stream}` : ""}${b ? ` · ${b.code}` : ""}`;
    };
    return { board, cls, subject, teacher, student, question, chapter, className };
  }, [boards, classes, subjects, teachers, students, questions]);
}

export function useCurrentUser() {
  const session = useStore((s) => s.session);
  const teachers = useStore((s) => s.teachers);
  const students = useStore((s) => s.students);
  if (session.role === "teacher") return { role: "teacher" as const, teacher: teachers.find((t) => t.id === session.userId) };
  if (session.role === "student") return { role: "student" as const, student: students.find((t) => t.id === session.userId) };
  return { role: session.role };
}
