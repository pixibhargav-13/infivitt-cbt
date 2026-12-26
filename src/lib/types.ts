export type Role = "admin" | "teacher" | "student";

export interface Board {
  id: string;
  name: string;
  code: string;
  description: string;
  medium: string;
  color: string;
}

export interface ClassLevel {
  id: string;
  boardId: string;
  name: string; // "Class 10"
  stream?: "Science" | "Commerce" | "Arts";
  sections: string[];
  semesters: number;
}

export interface Chapter {
  id: string;
  name: string;
  topics: string[];
}

export interface Subject {
  id: string;
  classId: string;
  name: string;
  code: string;
  color: string;
  chapters: Chapter[];
}

export interface Teacher {
  id: string;
  userId?: string; // sign-in account
  name: string;
  email: string;
  phone: string;
  empId: string;
  qualification: string;
  subjectIds: string[];
  classTeacherOf?: string; // classId-section
  status: "Active" | "On Leave" | "Inactive";
  joinedAt: string;
}

export interface Student {
  id: string;
  userId?: string; // sign-in account
  name: string;
  rollNo: string;
  classId: string;
  section: string;
  email: string;
  phone: string;
  guardian: string;
  status: "Active" | "Inactive";
}

export type QuestionType =
  | "MCQ"
  | "MSQ"
  | "TRUE_FALSE"
  | "FILL_BLANK"
  | "NUMERIC"
  | "MATCH"
  | "ASSERTION"
  | "SHORT"
  | "LONG";

export type Difficulty = "Easy" | "Medium" | "Hard";

export interface Option {
  id: string;
  text: string;
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface Question {
  id: string;
  subjectId: string;
  chapterId: string;
  topic: string;
  type: QuestionType;
  text: string;
  /** ASSERTION type: the reason statement (text holds the assertion). */
  reason?: string;
  options?: Option[];
  /** Option ids for MCQ/MSQ/TRUE_FALSE/ASSERTION. */
  correct?: string[];
  /** FILL_BLANK accepted answers, SHORT/LONG model answer. */
  answerText?: string;
  numeric?: { value: number; tolerance: number };
  pairs?: MatchPair[];
  explanation: string;
  difficulty: Difficulty;
  marks: number;
  negative: number;
  bloom: "Remember" | "Understand" | "Apply" | "Analyse" | "Evaluate" | "Create";
  tags: string[];
  review?: Exclude<ReviewStatus, "None">;
  /** Why the admin sent it back. */
  reviewNote?: string;
  createdBy: string;
  createdAt: string;
}

export type TestType =
  | "Class Test"
  | "Unit Test"
  | "Mid Semester"
  | "End Semester"
  | "Practice"
  | "Mock Test";

export interface TestSection {
  id: string;
  title: string;
  subjectId: string;
  questionIds: string[];
}

export interface TestSettings {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  negativeMarking: boolean;
  showResult: boolean;
  allowSolutions: boolean;
  fullscreen: boolean;
  tabSwitchLimit: number;
  calculator: boolean;
}

export type TestStatus = "Draft" | "Scheduled" | "Live" | "Completed";

/**
 * Admin approval. A teacher's test is "Pending" from the moment they publish it until an admin
 * approves it (it then goes live) or sends it back ("Rejected") with a note. Questions written by
 * teachers go through the same states, without "None".
 */
export type ReviewStatus = "None" | "Pending" | "Approved" | "Rejected";

export interface Test {
  id: string;
  title: string;
  type: TestType;
  classId: string;
  sectionsFor: string[]; // class sections ("A","B")
  semester: number;
  sections: TestSection[];
  durationMin: number;
  startAt: string;
  endAt: string;
  instructions: string;
  settings: TestSettings;
  status: TestStatus;
  review?: ReviewStatus;
  /** Why the admin sent it back. */
  reviewNote?: string;
  reviewedBy?: string;
  submittedAt?: string;
  createdBy: string;
  createdAt: string;
}

export type QStatus = "notVisited" | "notAnswered" | "answered" | "marked" | "answeredMarked";

/** Answer payload: option ids, text, number string, or match mapping (left index -> right index). */
export type AnswerValue = string[] | string | Record<number, number>;

export interface Attempt {
  id: string;
  testId: string;
  studentId: string;
  answers: Record<string, AnswerValue>;
  status: Record<string, QStatus>;
  timeSpent: Record<string, number>;
  startedAt: string;
  submittedAt?: string;
  tabSwitches: number;
  /** Teacher marks for SHORT/LONG answers. */
  manualMarks: Record<string, number>;
}
