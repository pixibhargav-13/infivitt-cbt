import type {
  Attempt,
  Board,
  Chapter,
  ClassLevel,
  Question,
  QStatus,
  Student,
  Subject,
  Teacher,
  Test,
  TestSettings,
} from "./types";
import { isCorrectForSeed } from "./scoring";

/* ---------- helpers ---------- */

const chapters = (subjectId: string, list: (string | [string, string[]])[]): Chapter[] =>
  list.map((c, i) => {
    const [name, topics] = typeof c === "string" ? [c, []] : c;
    return { id: `${subjectId}-c${i + 1}`, name, topics };
  });

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const iso = (d: Date) => d.toISOString();
const shift = (base: Date, days: number, hours = 0) =>
  new Date(base.getTime() + days * 86400000 + hours * 3600000);

/* ---------- institution ---------- */

export const institute = {
  name: "Sunrise International School",
  city: "Ahmedabad, Gujarat",
  code: "SIS-AMD-0421",
  session: "2026–27",
};

/* ---------- boards & classes ---------- */

export const seedBoards: Board[] = [
  { id: "b-cbse", name: "Central Board of Secondary Education", code: "CBSE", description: "NCERT curriculum, national board", medium: "English", color: "#0047BA" },
  { id: "b-icse", name: "Council for the Indian School Certificate Examinations", code: "ICSE", description: "CISCE curriculum, ICSE (10) & ISC (12)", medium: "English", color: "#009FD9" },
  { id: "b-gseb", name: "Gujarat Secondary & Higher Secondary Education Board", code: "GSEB", description: "State board — Gujarat", medium: "English / Gujarati", color: "#7C3AED" },
  { id: "b-msbshse", name: "Maharashtra State Board of Secondary & Higher Secondary Education", code: "MSBSHSE", description: "State board — Maharashtra (SSC/HSC)", medium: "English / Marathi", color: "#E8590C" },
];

export const seedClasses: ClassLevel[] = [
  { id: "c-cbse-9", boardId: "b-cbse", name: "Class 9", sections: ["A", "B"], semesters: 2 },
  { id: "c-cbse-10", boardId: "b-cbse", name: "Class 10", sections: ["A", "B", "C"], semesters: 2 },
  { id: "c-cbse-11s", boardId: "b-cbse", name: "Class 11", stream: "Science", sections: ["A"], semesters: 2 },
  { id: "c-cbse-11c", boardId: "b-cbse", name: "Class 11", stream: "Commerce", sections: ["A"], semesters: 2 },
  { id: "c-cbse-12s", boardId: "b-cbse", name: "Class 12", stream: "Science", sections: ["A", "B"], semesters: 2 },
  { id: "c-icse-10", boardId: "b-icse", name: "Class 10", sections: ["A"], semesters: 2 },
  { id: "c-gseb-10", boardId: "b-gseb", name: "Class 10", sections: ["A", "B"], semesters: 2 },
  { id: "c-gseb-12s", boardId: "b-gseb", name: "Class 12", stream: "Science", sections: ["A"], semesters: 2 },
  { id: "c-msb-10", boardId: "b-msbshse", name: "Class 10", sections: ["A"], semesters: 2 },
];

/* ---------- subjects & syllabus ---------- */

export const seedSubjects: Subject[] = [
  {
    id: "s10-math", classId: "c-cbse-10", name: "Mathematics", code: "041", color: "#0047BA",
    chapters: chapters("s10-math", [
      ["Real Numbers", ["Fundamental Theorem of Arithmetic", "HCF & LCM", "Irrational numbers"]],
      ["Polynomials", ["Zeroes of a polynomial", "Relation between zeroes and coefficients"]],
      ["Pair of Linear Equations in Two Variables", ["Graphical method", "Substitution", "Elimination"]],
      ["Quadratic Equations", ["Factorisation", "Quadratic formula", "Nature of roots"]],
      ["Arithmetic Progressions", ["nth term", "Sum of n terms"]],
      ["Triangles", ["Similarity", "Basic Proportionality Theorem"]],
      ["Coordinate Geometry", ["Distance formula", "Section formula"]],
      ["Introduction to Trigonometry", ["Trigonometric ratios", "Identities"]],
      ["Some Applications of Trigonometry", ["Heights and distances"]],
      ["Circles", ["Tangent to a circle", "Number of tangents"]],
      ["Areas Related to Circles", ["Sector and segment"]],
      ["Surface Areas and Volumes", ["Combination of solids"]],
      ["Statistics", ["Mean", "Median", "Mode"]],
      ["Probability", ["Classical probability"]],
    ]),
  },
  {
    id: "s10-sci", classId: "c-cbse-10", name: "Science", code: "086", color: "#0B8A5E",
    chapters: chapters("s10-sci", [
      ["Chemical Reactions and Equations", ["Types of reactions", "Balancing equations"]],
      ["Acids, Bases and Salts", ["pH scale", "Salts"]],
      ["Metals and Non-metals", ["Reactivity series", "Properties"]],
      ["Carbon and its Compounds", ["Homologous series", "Functional groups"]],
      ["Life Processes", ["Nutrition", "Respiration", "Transportation"]],
      ["Control and Coordination", ["Nervous system", "Plant hormones"]],
      "How do Organisms Reproduce?",
      ["Heredity", ["Mendel's experiments"]],
      ["Light – Reflection and Refraction", ["Spherical mirrors", "Lenses"]],
      ["The Human Eye and the Colourful World", ["Scattering of light", "Dispersion"]],
      ["Electricity", ["Ohm's law", "Resistors in series & parallel", "Electric power"]],
      ["Magnetic Effects of Electric Current", ["Fleming's rules"]],
      ["Our Environment", ["Ecosystem", "Biodegradable waste"]],
    ]),
  },
  {
    id: "s10-eng", classId: "c-cbse-10", name: "English", code: "184", color: "#C2410C",
    chapters: chapters("s10-eng", [
      "A Letter to God", "Nelson Mandela: Long Walk to Freedom", "Two Stories about Flying",
      "From the Diary of Anne Frank", "Glimpses of India", "Mijbil the Otter", "Madam Rides the Bus",
      "The Sermon at Benares", "The Proposal",
      ["Grammar", ["Tenses", "Voice", "Prepositions", "Vocabulary"]],
      "Reading Comprehension",
      ["Writing Skills", ["Formal letter", "Analytical paragraph"]],
    ]),
  },
  {
    id: "s10-sst", classId: "c-cbse-10", name: "Social Science", code: "087", color: "#7C3AED",
    chapters: chapters("s10-sst", [
      "The Rise of Nationalism in Europe", "Nationalism in India", "The Making of a Global World",
      "Print Culture and the Modern World", "Resources and Development", "Water Resources", "Agriculture",
      "Minerals and Energy Resources", "Manufacturing Industries", "Power Sharing", "Federalism",
      "Gender, Religion and Caste", "Political Parties", "Outcomes of Democracy", "Development",
      "Sectors of the Indian Economy", "Money and Credit", "Globalisation and the Indian Economy",
    ]),
  },
  {
    id: "s10-hin", classId: "c-cbse-10", name: "Hindi (Course B)", code: "085", color: "#B45309",
    chapters: chapters("s10-hin", ["Sakhi (Kabir)", "Pad (Meera)", "Manushyata", "Bade Bhai Sahab", "Diary ka Ek Panna", "Vyakaran", "Lekhan"]),
  },
  {
    id: "s9-math", classId: "c-cbse-9", name: "Mathematics", code: "041", color: "#0047BA",
    chapters: chapters("s9-math", [
      "Number Systems", "Polynomials", "Coordinate Geometry", "Linear Equations in Two Variables",
      "Introduction to Euclid's Geometry", "Lines and Angles", "Triangles", "Quadrilaterals", "Circles",
      "Heron's Formula", "Surface Areas and Volumes", "Statistics",
    ]),
  },
  {
    id: "s9-sci", classId: "c-cbse-9", name: "Science", code: "086", color: "#0B8A5E",
    chapters: chapters("s9-sci", [
      "Matter in Our Surroundings", "Is Matter Around Us Pure?", "Atoms and Molecules", "Structure of the Atom",
      "The Fundamental Unit of Life", "Tissues", "Motion", "Force and Laws of Motion", "Gravitation",
      "Work and Energy", "Sound", "Improvement in Food Resources",
    ]),
  },
  {
    id: "s12-phy", classId: "c-cbse-12s", name: "Physics", code: "042", color: "#0047BA",
    chapters: chapters("s12-phy", [
      ["Electric Charges and Fields", ["Coulomb's law", "Gauss's law", "Electric flux"]],
      ["Electrostatic Potential and Capacitance", ["Capacitors", "Dielectrics"]],
      ["Current Electricity", ["Kirchhoff's laws", "Combination of resistors"]],
      "Moving Charges and Magnetism", "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current",
      "Electromagnetic Waves", ["Ray Optics and Optical Instruments", ["Total internal reflection", "Lenses"]],
      "Wave Optics", ["Dual Nature of Radiation and Matter", ["Photoelectric effect"]], "Atoms", "Nuclei",
      ["Semiconductor Electronics", ["p-n junction", "Diode characteristics"]],
    ]),
  },
  {
    id: "s12-chem", classId: "c-cbse-12s", name: "Chemistry", code: "043", color: "#0B8A5E",
    chapters: chapters("s12-chem", [
      ["Solutions", ["Colligative properties"]], "Electrochemistry", ["Chemical Kinetics", ["Order of reaction", "Half-life"]],
      "The d- and f-Block Elements", ["Coordination Compounds", ["IUPAC nomenclature"]], "Haloalkanes and Haloarenes",
      "Alcohols, Phenols and Ethers", "Aldehydes, Ketones and Carboxylic Acids", "Amines", ["Biomolecules", ["Nucleic acids"]],
    ]),
  },
  {
    id: "s12-math", classId: "c-cbse-12s", name: "Mathematics", code: "041", color: "#C2410C",
    chapters: chapters("s12-math", [
      "Relations and Functions", "Inverse Trigonometric Functions", ["Matrices", ["Types", "Operations"]], "Determinants",
      ["Continuity and Differentiability", ["Chain rule"]], "Application of Derivatives", ["Integrals", ["Definite integrals"]],
      "Application of Integrals", "Differential Equations", "Vector Algebra", "Three Dimensional Geometry",
      ["Linear Programming", ["Graphical method"]], "Probability",
    ]),
  },
  {
    id: "s12-bio", classId: "c-cbse-12s", name: "Biology", code: "044", color: "#7C3AED",
    chapters: chapters("s12-bio", [
      "Sexual Reproduction in Flowering Plants", "Human Reproduction", "Reproductive Health",
      "Principles of Inheritance and Variation", "Molecular Basis of Inheritance", "Evolution", "Human Health and Disease",
      "Microbes in Human Welfare", "Biotechnology: Principles and Processes", "Biotechnology and its Applications",
      "Organisms and Populations", "Ecosystem", "Biodiversity and Conservation",
    ]),
  },
  {
    id: "s12-eng", classId: "c-cbse-12s", name: "English Core", code: "301", color: "#B45309",
    chapters: chapters("s12-eng", ["The Last Lesson", "Lost Spring", "Deep Water", "The Rattrap", "Indigo", "Poets and Pancakes", "Going Places", "Writing Skills"]),
  },
  { id: "s11s-phy", classId: "c-cbse-11s", name: "Physics", code: "042", color: "#0047BA", chapters: chapters("s11s-phy", ["Units and Measurements", "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion", "Work, Energy and Power", "Gravitation"]) },
  { id: "s11s-chem", classId: "c-cbse-11s", name: "Chemistry", code: "043", color: "#0B8A5E", chapters: chapters("s11s-chem", ["Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements", "Chemical Bonding", "Thermodynamics", "Equilibrium"]) },
  { id: "s11s-math", classId: "c-cbse-11s", name: "Mathematics", code: "041", color: "#C2410C", chapters: chapters("s11s-math", ["Sets", "Relations and Functions", "Trigonometric Functions", "Complex Numbers", "Linear Inequalities", "Permutations and Combinations"]) },
  { id: "s11c-acc", classId: "c-cbse-11c", name: "Accountancy", code: "055", color: "#0047BA", chapters: chapters("s11c-acc", ["Introduction to Accounting", "Theory Base of Accounting", "Recording of Transactions", "Bank Reconciliation Statement", "Trial Balance"]) },
  { id: "s11c-eco", classId: "c-cbse-11c", name: "Economics", code: "030", color: "#0B8A5E", chapters: chapters("s11c-eco", ["Introduction to Statistics", "Collection of Data", "Organisation of Data", "Measures of Central Tendency", "Introduction to Microeconomics"]) },
  { id: "s11c-bst", classId: "c-cbse-11c", name: "Business Studies", code: "054", color: "#7C3AED", chapters: chapters("s11c-bst", ["Nature and Purpose of Business", "Forms of Business Organisation", "Public, Private and Global Enterprises", "Business Services"]) },
  { id: "si10-math", classId: "c-icse-10", name: "Mathematics", code: "ICSE-M", color: "#0047BA", chapters: chapters("si10-math", ["GST", "Banking", "Shares and Dividends", "Linear Inequations", "Quadratic Equations", "Matrices"]) },
  { id: "si10-phy", classId: "c-icse-10", name: "Physics", code: "ICSE-P", color: "#0B8A5E", chapters: chapters("si10-phy", ["Force", "Work, Energy and Power", "Machines", "Refraction of Light", "Spectrum", "Sound"]) },
  { id: "sg10-math", classId: "c-gseb-10", name: "Mathematics", code: "GS-12", color: "#0047BA", chapters: chapters("sg10-math", ["Real Numbers", "Polynomials", "Pair of Linear Equations", "Quadratic Equations", "Arithmetic Progression"]) },
  { id: "sg10-sci", classId: "c-gseb-10", name: "Science and Technology", code: "GS-11", color: "#0B8A5E", chapters: chapters("sg10-sci", ["Chemical Reactions", "Acids, Bases and Salts", "Metals and Non-metals", "Life Processes"]) },
  { id: "sg10-guj", classId: "c-gseb-10", name: "Gujarati (FL)", code: "GS-01", color: "#B45309", chapters: chapters("sg10-guj", ["Gadya", "Padya", "Vyakaran", "Lekhan"]) },
  { id: "sg12-phy", classId: "c-gseb-12s", name: "Physics", code: "GS-054", color: "#0047BA", chapters: chapters("sg12-phy", ["Electric Charges and Fields", "Current Electricity", "Ray Optics"]) },
  { id: "sm10-math", classId: "c-msb-10", name: "Mathematics Part I", code: "MS-71", color: "#0047BA", chapters: chapters("sm10-math", ["Linear Equations in Two Variables", "Quadratic Equations", "Arithmetic Progression", "Financial Planning", "Probability", "Statistics"]) },
];

/* ---------- people ---------- */

export const seedTeachers: Teacher[] = [
  { id: "t-1", name: "Priya Iyer", email: "priya.iyer@sunrise.edu.in", phone: "98250 41122", empId: "SIS-T-014", qualification: "M.Sc. Mathematics, B.Ed.", subjectIds: ["s10-math", "s9-math", "s12-math"], classTeacherOf: "c-cbse-10-A", status: "Active", joinedAt: "2019-06-10" },
  { id: "t-2", name: "Rahul Verma", email: "rahul.verma@sunrise.edu.in", phone: "98980 22314", empId: "SIS-T-021", qualification: "M.Sc. Physics, B.Ed.", subjectIds: ["s12-phy", "s11s-phy"], classTeacherOf: "c-cbse-12s-A", status: "Active", joinedAt: "2018-04-02" },
  { id: "t-3", name: "Neha Kapoor", email: "neha.kapoor@sunrise.edu.in", phone: "99099 18872", empId: "SIS-T-027", qualification: "M.Sc. Chemistry, B.Ed.", subjectIds: ["s12-chem", "s11s-chem"], status: "Active", joinedAt: "2020-07-15" },
  { id: "t-4", name: "Vikram Rao", email: "vikram.rao@sunrise.edu.in", phone: "97240 66190", empId: "SIS-T-008", qualification: "M.Sc. Zoology, B.Ed.", subjectIds: ["s10-sci", "s9-sci", "s12-bio"], classTeacherOf: "c-cbse-10-B", status: "Active", joinedAt: "2016-06-01" },
  { id: "t-5", name: "Ananya Desai", email: "ananya.desai@sunrise.edu.in", phone: "98793 55410", empId: "SIS-T-031", qualification: "M.A. English, B.Ed.", subjectIds: ["s10-eng", "s12-eng"], status: "Active", joinedAt: "2021-06-14" },
  { id: "t-6", name: "Mohammed Arif", email: "m.arif@sunrise.edu.in", phone: "90990 74321", empId: "SIS-T-019", qualification: "M.A. History, B.Ed.", subjectIds: ["s10-sst"], classTeacherOf: "c-cbse-10-C", status: "Active", joinedAt: "2017-11-20" },
  { id: "t-7", name: "Kavita Patel", email: "kavita.patel@sunrise.edu.in", phone: "98251 90876", empId: "SIS-T-035", qualification: "M.A. Hindi, B.Ed.", subjectIds: ["s10-hin", "sg10-guj"], status: "On Leave", joinedAt: "2022-01-05" },
  { id: "t-8", name: "Sandeep Joshi", email: "sandeep.joshi@sunrise.edu.in", phone: "94265 30017", empId: "SIS-T-040", qualification: "M.Com., B.Ed.", subjectIds: ["s11c-acc", "s11c-bst", "s11c-eco"], status: "Active", joinedAt: "2023-06-12" },
  { id: "t-9", name: "Farah Khan", email: "farah.khan@sunrise.edu.in", phone: "97129 84402", empId: "SIS-T-044", qualification: "M.Sc. Mathematics", subjectIds: ["sg10-math", "sm10-math", "si10-math", "s11s-math"], status: "Active", joinedAt: "2024-06-03" },
  { id: "t-10", name: "Arjun Nair", email: "arjun.nair@sunrise.edu.in", phone: "98240 11765", empId: "SIS-T-046", qualification: "M.Sc. Physics", subjectIds: ["si10-phy", "sg10-sci", "sg12-phy"], status: "Active", joinedAt: "2024-07-22" },
];

const firstNames = ["Aarav", "Diya", "Vihaan", "Ishita", "Arjun", "Saanvi", "Kabir", "Anika", "Reyansh", "Myra", "Advait", "Kiara", "Rohan", "Tanvi", "Yash", "Meera", "Dhruv", "Riya", "Krish", "Aanya", "Parth", "Navya", "Aditya", "Pooja", "Siddharth", "Nisha", "Harsh", "Sneha", "Om", "Khushi", "Dev", "Jiya", "Laksh", "Avni", "Neel", "Prisha"];
const lastNames = ["Sharma", "Patel", "Mehta", "Reddy", "Iyer", "Gupta", "Shah", "Nair", "Joshi", "Desai", "Kulkarni", "Singh", "Banerjee", "Chauhan", "Menon", "Trivedi", "Bhatt", "Rao"];

function makeStudents(): Student[] {
  const out: Student[] = [];
  const r = rng(42);
  let n = 1;
  const plan: [string, string, number][] = [
    ["c-cbse-10", "A", 18], ["c-cbse-10", "B", 14], ["c-cbse-10", "C", 10],
    ["c-cbse-9", "A", 8], ["c-cbse-12s", "A", 12], ["c-cbse-12s", "B", 8],
    ["c-cbse-11s", "A", 6], ["c-cbse-11c", "A", 6], ["c-icse-10", "A", 5], ["c-gseb-10", "A", 6], ["c-msb-10", "A", 4],
  ];
  for (const [classId, section, count] of plan) {
    for (let i = 0; i < count; i++) {
      const first = n === 1 ? "Aarav" : firstNames[Math.floor(r() * firstNames.length)];
      const last = n === 1 ? "Sharma" : lastNames[Math.floor(r() * lastNames.length)];
      const cls = seedClasses.find((c) => c.id === classId)!;
      const grade = cls.name.replace("Class ", "");
      out.push({
        id: `st-${n}`,
        name: `${first} ${last}`,
        rollNo: `${grade}${section}${String(i + 1).padStart(2, "0")}`,
        classId,
        section,
        email: `${first.toLowerCase()}.${last.toLowerCase()}${n}@student.sunrise.edu.in`,
        phone: `9${Math.floor(100000000 + r() * 899999999)}`,
        guardian: `${["Mr.", "Mrs."][Math.floor(r() * 2)]} ${["Rajesh", "Sunita", "Anil", "Kavita", "Manoj", "Rekha", "Suresh", "Geeta"][Math.floor(r() * 8)]} ${last}`,
        status: r() > 0.05 ? "Active" : "Inactive",
      });
      n++;
    }
  }
  out[0].status = "Active";
  return out;
}

export const seedStudents = makeStudents();

/* ---------- question bank ---------- */

const AR_OPTIONS = [
  { id: "a", text: "Both A and R are true, and R is the correct explanation of A." },
  { id: "b", text: "Both A and R are true, but R is not the correct explanation of A." },
  { id: "c", text: "A is true, but R is false." },
  { id: "d", text: "A is false, but R is true." },
];
const TF_OPTIONS = [
  { id: "t", text: "True" },
  { id: "f", text: "False" },
];

type QIn = Omit<Question, "id" | "createdAt" | "createdBy" | "tags" | "bloom" | "negative" | "options" | "explanation"> & {
  options?: string[] | { id: string; text: string }[];
  createdBy?: string;
  tags?: string[];
  bloom?: Question["bloom"];
  negative?: number;
  explanation?: string;
};

const q = (subjectId: string, ch: number, data: Omit<QIn, "subjectId" | "chapterId">): QIn => ({
  subjectId,
  chapterId: `${subjectId}-c${ch}`,
  ...data,
});

const opts = (...list: string[]) => list;

const rawQuestions: QIn[] = [
  // Class 10 Mathematics
  q("s10-math", 1, { topic: "HCF & LCM", type: "MCQ", text: "The HCF of 96 and 404 is:", options: opts("4", "8", "12", "16"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "96 = 2⁵ × 3 and 404 = 2² × 101. Common factor = 2² = 4." }),
  q("s10-math", 1, { topic: "HCF & LCM", type: "MCQ", text: "If HCF(306, 657) = 9, then LCM(306, 657) is:", options: opts("22338", "22388", "20338", "23338"), correct: ["a"], difficulty: "Medium", marks: 1, explanation: "LCM = (306 × 657) ÷ 9 = 306 × 73 = 22338." }),
  q("s10-math", 2, { topic: "Relation between zeroes and coefficients", type: "NUMERIC", text: "If α and β are the zeroes of the polynomial x² − 5x + 6, find the value of α² + β².", numeric: { value: 13, tolerance: 0 }, difficulty: "Medium", marks: 2, explanation: "α + β = 5, αβ = 6. α² + β² = (α + β)² − 2αβ = 25 − 12 = 13." }),
  q("s10-math", 3, { topic: "Graphical method", type: "MCQ", text: "The pair of equations x + 2y = 3 and 2x + 4y = 6 has:", options: opts("A unique solution", "No solution", "Infinitely many solutions", "Exactly two solutions"), correct: ["c"], difficulty: "Medium", marks: 1, explanation: "a₁/a₂ = b₁/b₂ = c₁/c₂ = 1/2, so the lines are coincident." }),
  q("s10-math", 4, { topic: "Nature of roots", type: "MCQ", text: "The discriminant of the quadratic equation 2x² − 4x + 3 = 0 is:", options: opts("−8", "8", "40", "−40"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "D = b² − 4ac = 16 − 24 = −8." }),
  q("s10-math", 4, { topic: "Nature of roots", type: "TRUE_FALSE", text: "The quadratic equation x² + 4x + 4 = 0 has two equal real roots.", correct: ["t"], difficulty: "Easy", marks: 1, explanation: "D = 16 − 16 = 0, so the roots are real and equal (x = −2)." }),
  q("s10-math", 5, { topic: "nth term", type: "FILL_BLANK", text: "The 10th term of the AP 2, 7, 12, … is ____.", answerText: "47", difficulty: "Easy", marks: 1, explanation: "a = 2, d = 5. a₁₀ = 2 + 9 × 5 = 47." }),
  q("s10-math", 5, { topic: "Sum of n terms", type: "NUMERIC", text: "Find the sum of the first 20 terms of the AP 1, 4, 7, 10, …", numeric: { value: 590, tolerance: 0 }, difficulty: "Medium", marks: 2, explanation: "S₂₀ = 20/2 × [2(1) + 19(3)] = 10 × 59 = 590." }),
  q("s10-math", 6, { topic: "Basic Proportionality Theorem", type: "MCQ", text: "In ΔABC, DE ∥ BC with AD = 2 cm, DB = 3 cm and AE = 4 cm. The length of EC is:", options: opts("6 cm", "5 cm", "8 cm", "4.5 cm"), correct: ["a"], difficulty: "Medium", marks: 1, explanation: "By BPT, AD/DB = AE/EC ⇒ 2/3 = 4/EC ⇒ EC = 6 cm." }),
  q("s10-math", 7, { topic: "Distance formula", type: "MCQ", text: "The distance of the point (3, 4) from the origin is:", options: opts("5 units", "7 units", "25 units", "√7 units"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "√(3² + 4²) = √25 = 5." }),
  q("s10-math", 8, { topic: "Trigonometric ratios", type: "MCQ", text: "If sin A = 3/5 (A is acute), then cos A is:", options: opts("4/5", "3/4", "5/4", "5/3"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "cos A = √(1 − 9/25) = 4/5." }),
  q("s10-math", 8, { topic: "Identities", type: "MSQ", text: "Which of the following are trigonometric identities? (Select all that apply)", options: opts("sin²θ + cos²θ = 1", "1 + tan²θ = sec²θ", "1 + cot²θ = cosec²θ", "sec²θ + tan²θ = 1"), correct: ["a", "b", "c"], difficulty: "Medium", marks: 2, explanation: "The first three are the standard Pythagorean identities. sec²θ − tan²θ = 1, not sec²θ + tan²θ." }),
  q("s10-math", 9, { topic: "Heights and distances", type: "LONG", text: "A tower stands vertically on the ground. From a point on the ground 15 m away from the foot of the tower, the angle of elevation of the top of the tower is 60°. Find the height of the tower. Show all steps.", answerText: "tan 60° = h / 15 ⇒ h = 15√3 m ≈ 25.98 m.", difficulty: "Medium", marks: 3, explanation: "Use tan θ = perpendicular / base." }),
  q("s10-math", 10, { topic: "Number of tangents", type: "MCQ", text: "The number of tangents that can be drawn to a circle from a point outside it is:", options: opts("1", "2", "Infinitely many", "0"), correct: ["b"], difficulty: "Easy", marks: 1, explanation: "Exactly two tangents can be drawn from an external point." }),
  q("s10-math", 12, { topic: "Combination of solids", type: "MATCH", text: "Match each solid with the formula for its volume.", pairs: [ { left: "Cylinder", right: "πr²h" }, { left: "Cone", right: "⅓πr²h" }, { left: "Sphere", right: "⁴⁄₃πr³" }, { left: "Hemisphere", right: "⅔πr³" } ], difficulty: "Medium", marks: 2, explanation: "Standard mensuration formulas." }),
  q("s10-math", 13, { topic: "Mean", type: "SHORT", text: "Find the mean of the observations 4, 6, 8, 10 and 12. Show your working.", answerText: "Mean = (4 + 6 + 8 + 10 + 12) / 5 = 40 / 5 = 8", difficulty: "Easy", marks: 2, explanation: "Mean = sum of observations ÷ number of observations." }),
  q("s10-math", 14, { topic: "Classical probability", type: "ASSERTION", text: "The probability of an event can be 1.2.", reason: "The probability of an event always lies between 0 and 1 (both inclusive).", correct: ["d"], difficulty: "Easy", marks: 1, explanation: "0 ≤ P(E) ≤ 1, so the assertion is false while the reason is true." }),

  // Class 10 Science
  q("s10-sci", 1, { topic: "Types of reactions", type: "MCQ", text: "Which of the following is a decomposition reaction?", options: opts("2H₂ + O₂ → 2H₂O", "CaCO₃ → CaO + CO₂", "Zn + CuSO₄ → ZnSO₄ + Cu", "NaOH + HCl → NaCl + H₂O"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "A single reactant breaks into two products on heating." }),
  q("s10-sci", 2, { topic: "pH scale", type: "MCQ", text: "The pH of a neutral solution at 25 °C is:", options: opts("0", "7", "14", "1"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "Neutral solutions have [H⁺] = 10⁻⁷ M, so pH = 7." }),
  q("s10-sci", 3, { topic: "Properties", type: "MSQ", text: "Which of the following metals react vigorously with cold water? (Select all that apply)", options: opts("Sodium", "Potassium", "Copper", "Gold"), correct: ["a", "b"], difficulty: "Medium", marks: 2, createdBy: "t-4", explanation: "Na and K react violently with cold water; Cu and Au do not react." }),
  q("s10-sci", 4, { topic: "Homologous series", type: "FILL_BLANK", text: "The general formula of alkanes is ____.", answerText: "CnH2n+2|CₙH₂ₙ₊₂", difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "Alkanes are saturated hydrocarbons: CₙH₂ₙ₊₂." }),
  q("s10-sci", 5, { topic: "Nutrition", type: "MCQ", text: "The site of photosynthesis in a plant cell is the:", options: opts("Mitochondrion", "Chloroplast", "Ribosome", "Nucleus"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "Chloroplasts contain chlorophyll which traps light energy." }),
  q("s10-sci", 5, { topic: "Nutrition", type: "MATCH", text: "Match the digestive enzyme / juice with the organ that secretes it.", pairs: [ { left: "Pepsin", right: "Stomach" }, { left: "Bile", right: "Liver" }, { left: "Salivary amylase", right: "Salivary glands" }, { left: "Trypsin", right: "Pancreas" } ], difficulty: "Medium", marks: 2, createdBy: "t-4", explanation: "Each enzyme is produced by a specific organ of the digestive system." }),
  q("s10-sci", 6, { topic: "Plant hormones", type: "TRUE_FALSE", text: "Auxin promotes cell elongation in plants.", correct: ["t"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "Auxin synthesised at the shoot tip helps cells grow longer." }),
  q("s10-sci", 8, { topic: "Mendel's experiments", type: "SHORT", text: "State Mendel's law of independent assortment.", answerText: "When two pairs of traits are combined in a hybrid, the segregation of one pair of characters is independent of the other pair.", difficulty: "Medium", marks: 2, createdBy: "t-4", explanation: "Seen in the 9:3:3:1 ratio of a dihybrid cross." }),
  q("s10-sci", 9, { topic: "Spherical mirrors", type: "MCQ", text: "The focal length of a concave mirror whose radius of curvature is 30 cm is:", options: opts("15 cm", "30 cm", "60 cm", "7.5 cm"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "f = R/2 = 15 cm." }),
  q("s10-sci", 10, { topic: "Scattering of light", type: "ASSERTION", text: "The sky appears blue during the day.", reason: "Blue light is scattered more than red light by particles in the atmosphere because of its shorter wavelength.", correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-4", explanation: "Rayleigh scattering ∝ 1/λ⁴, so shorter blue wavelengths scatter the most." }),
  q("s10-sci", 11, { topic: "Resistors in series & parallel", type: "NUMERIC", text: "Three resistors of 2 Ω, 3 Ω and 5 Ω are connected in series to a 10 V battery. Find the current (in A) in the circuit.", numeric: { value: 1, tolerance: 0 }, difficulty: "Medium", marks: 2, createdBy: "t-4", explanation: "R = 2 + 3 + 5 = 10 Ω, I = V/R = 1 A." }),
  q("s10-sci", 11, { topic: "Electric power", type: "NUMERIC", text: "An electric heater of 1000 W is used for 2 hours. How much energy (in kWh) does it consume?", numeric: { value: 2, tolerance: 0 }, difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "E = P × t = 1 kW × 2 h = 2 kWh." }),
  q("s10-sci", 12, { topic: "Fleming's rules", type: "MCQ", text: "The direction of force on a current-carrying conductor placed in a magnetic field is given by:", options: opts("Fleming's left-hand rule", "Fleming's right-hand rule", "Right-hand thumb rule", "Snell's law"), correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-4", explanation: "The left-hand rule gives the direction of motion (force) in a motor." }),
  q("s10-sci", 13, { topic: "Biodegradable waste", type: "MCQ", text: "Which of the following is biodegradable?", options: opts("Vegetable peels", "Polythene", "Glass", "DDT"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-4", explanation: "Vegetable peels are broken down by micro-organisms." }),

  // Class 10 English
  q("s10-eng", 1, { topic: "", type: "MCQ", text: "In 'A Letter to God', Lencho compared the large raindrops to:", options: opts("New coins", "Pearls", "Diamonds", "Silver beads"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-5", explanation: "He called the big drops ten-cent pieces and the small ones fives." }),
  q("s10-eng", 2, { topic: "", type: "MCQ", text: "Nelson Mandela was sworn in as the first Black President of South Africa on:", options: opts("10 May 1994", "26 January 1950", "11 February 1990", "27 April 1994"), correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-5", explanation: "The inauguration took place in Pretoria on 10 May 1994." }),
  q("s10-eng", 4, { topic: "", type: "TRUE_FALSE", text: "Anne Frank named her diary 'Kitty'.", correct: ["t"], difficulty: "Easy", marks: 1, createdBy: "t-5", explanation: "She addressed her diary entries to 'Kitty'." }),
  q("s10-eng", 10, { topic: "Vocabulary", type: "MCQ", text: "The speech was so ____ that half the audience dozed off. Choose the most suitable word.", options: opts("riveting", "tedious", "inspiring", "thrilling"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-5", explanation: "'Tedious' (boring) explains why people fell asleep." }),
  q("s10-eng", 10, { topic: "Prepositions", type: "FILL_BLANK", text: "She has been living in Delhi ____ 2015.", answerText: "since", difficulty: "Easy", marks: 1, createdBy: "t-5", explanation: "'Since' is used with a point of time in the perfect continuous tense." }),
  q("s10-eng", 10, { topic: "Voice", type: "MCQ", text: "Choose the correct passive form of: 'The teacher praised the students.'", options: opts("The students were praised by the teacher.", "The students are praised by the teacher.", "The students had praised the teacher.", "The teacher was praised by the students."), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-5", explanation: "Simple past active → was/were + past participle." }),
  q("s10-eng", 12, { topic: "Formal letter", type: "LONG", text: "Write a letter to the editor of a national daily expressing your concern about the increasing noise pollution in your locality. (120–150 words)", answerText: "Format: sender's address, date, editor's address, subject, salutation, body (causes, effects, suggestions), closing.", difficulty: "Medium", marks: 5, createdBy: "t-5", explanation: "Marks: format 1, content 2, expression 2." }),

  // Class 10 Social Science
  q("s10-sst", 2, { topic: "", type: "MCQ", text: "Gandhiji withdrew the Non-Cooperation Movement after the violent incident at:", options: opts("Chauri Chaura", "Jallianwala Bagh", "Dandi", "Champaran"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-6", explanation: "The Chauri Chaura incident took place in February 1922." }),
  q("s10-sst", 1, { topic: "", type: "MATCH", text: "Match the personality with the associated event or role in the unification of Europe.", pairs: [ { left: "Giuseppe Mazzini", right: "Founded Young Italy" }, { left: "Otto von Bismarck", right: "Unification of Germany" }, { left: "Count Cavour", right: "Chief Minister of Sardinia-Piedmont" }, { left: "Giuseppe Garibaldi", right: "Led the Red Shirts" } ], difficulty: "Medium", marks: 2, createdBy: "t-6", explanation: "Key figures of 19th-century European nationalism." }),
  q("s10-sst", 5, { topic: "", type: "MCQ", text: "Black soil is most suitable for growing:", options: opts("Cotton", "Rice", "Tea", "Wheat"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-6", explanation: "Black (regur) soil retains moisture and is ideal for cotton." }),
  q("s10-sst", 11, { topic: "", type: "MCQ", text: "Which of the following subjects is included in the Union List?", options: opts("Defence", "Police", "Agriculture", "Trade within a state"), correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-6", explanation: "Defence is a subject of national importance in the Union List." }),
  q("s10-sst", 16, { topic: "", type: "MCQ", text: "Which sector of the economy is also called the service sector?", options: opts("Primary", "Secondary", "Tertiary", "Quaternary"), correct: ["c"], difficulty: "Easy", marks: 1, createdBy: "t-6", explanation: "The tertiary sector provides services rather than goods." }),
  q("s10-sst", 17, { topic: "", type: "TRUE_FALSE", text: "The Reserve Bank of India supervises the functioning of formal sources of loans.", correct: ["t"], difficulty: "Easy", marks: 1, createdBy: "t-6", explanation: "RBI monitors banks' lending and reserves." }),
  q("s10-sst", 18, { topic: "", type: "SHORT", text: "What is globalisation? Mention two factors that have enabled globalisation.", answerText: "Globalisation is the rapid integration of countries through trade, investment and technology. Factors: rapid improvement in technology (transport, IT) and liberalisation of trade and investment policies.", difficulty: "Medium", marks: 3, createdBy: "t-6", explanation: "Definition 1 mark + two factors 1 mark each." }),

  // Class 12 Physics
  q("s12-phy", 1, { topic: "Electric flux", type: "MCQ", text: "The SI unit of electric flux is:", options: opts("N C⁻¹ m²", "N m² C⁻¹", "C N⁻¹ m⁻²", "N C m⁻²"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-2", explanation: "Φ = E·A, unit (N/C)(m²) = N m² C⁻¹." }),
  q("s12-phy", 2, { topic: "Dielectrics", type: "NUMERIC", text: "A parallel-plate capacitor has a capacitance of 4 µF. A dielectric of constant K = 3 completely fills the gap. Find the new capacitance in µF.", numeric: { value: 12, tolerance: 0 }, difficulty: "Easy", marks: 1, createdBy: "t-2", explanation: "C' = KC = 3 × 4 = 12 µF." }),
  q("s12-phy", 3, { topic: "Combination of resistors", type: "NUMERIC", text: "A wire of resistance 12 Ω is bent into a circle. Find the effective resistance (in Ω) between two diametrically opposite points.", numeric: { value: 3, tolerance: 0 }, difficulty: "Medium", marks: 2, createdBy: "t-2", explanation: "Two 6 Ω halves in parallel: 6 × 6 / 12 = 3 Ω." }),
  q("s12-phy", 9, { topic: "Total internal reflection", type: "MSQ", text: "Which of the following are necessary conditions for total internal reflection? (Select all that apply)", options: opts("Light travels from a denser to a rarer medium", "Angle of incidence exceeds the critical angle", "Light travels from a rarer to a denser medium", "Angle of incidence is zero"), correct: ["a", "b"], difficulty: "Medium", marks: 2, createdBy: "t-2", explanation: "TIR needs denser → rarer and i > critical angle." }),
  q("s12-phy", 11, { topic: "Photoelectric effect", type: "MCQ", text: "The photoelectric effect demonstrates the ____ nature of light.", options: opts("wave", "particle", "transverse", "longitudinal"), correct: ["b"], difficulty: "Easy", marks: 1, createdBy: "t-2", explanation: "Light behaves as photons (quanta) in photoemission." }),
  q("s12-phy", 14, { topic: "Diode characteristics", type: "ASSERTION", text: "A semiconductor diode does not obey Ohm's law.", reason: "The V–I characteristic of a diode is non-linear.", correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-2", explanation: "Ohmic devices have a linear V–I graph; diodes do not." }),

  // Class 12 Chemistry
  q("s12-chem", 1, { topic: "Colligative properties", type: "MCQ", text: "Which of the following is a colligative property?", options: opts("Osmotic pressure", "Viscosity", "Surface tension", "Density"), correct: ["a"], difficulty: "Easy", marks: 1, createdBy: "t-3", explanation: "Colligative properties depend only on the number of solute particles." }),
  q("s12-chem", 3, { topic: "Order of reaction", type: "MCQ", text: "The unit of the rate constant for a first-order reaction is:", options: opts("s⁻¹", "mol L⁻¹ s⁻¹", "L mol⁻¹ s⁻¹", "mol² L⁻² s⁻¹"), correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-3", explanation: "k = (1/t) ln([A]₀/[A]) has units of time⁻¹." }),
  q("s12-chem", 3, { topic: "Half-life", type: "NUMERIC", text: "The half-life of a first-order reaction is 30 min. What percentage of the reactant remains after 90 min?", numeric: { value: 12.5, tolerance: 0.1 }, difficulty: "Medium", marks: 2, createdBy: "t-3", explanation: "90 min = 3 half-lives ⇒ (1/2)³ = 12.5 %." }),
  q("s12-chem", 5, { topic: "IUPAC nomenclature", type: "MCQ", text: "The IUPAC name of [Co(NH₃)₆]Cl₃ is:", options: opts("Hexaamminecobalt(III) chloride", "Hexaamminecobalt(II) chloride", "Cobalt hexaammine chloride", "Hexaamminecobaltate(III) chloride"), correct: ["a"], difficulty: "Medium", marks: 1, createdBy: "t-3", explanation: "Cationic complex, Co in +3 state." }),
  q("s12-chem", 10, { topic: "Nucleic acids", type: "FILL_BLANK", text: "The sugar present in DNA is ____.", answerText: "deoxyribose|2-deoxyribose|β-D-2-deoxyribose", difficulty: "Easy", marks: 1, createdBy: "t-3", explanation: "DNA contains β-D-2-deoxyribose; RNA contains ribose." }),

  // Class 12 Mathematics
  q("s12-math", 1, { topic: "", type: "TRUE_FALSE", text: "Every one-one function is necessarily onto.", correct: ["f"], difficulty: "Easy", marks: 1, explanation: "f: N → N, f(x) = 2x is one-one but not onto." }),
  q("s12-math", 3, { topic: "Operations", type: "MCQ", text: "If A is a square matrix of order 3 with |A| = 5, then |2A| equals:", options: opts("40", "10", "20", "80"), correct: ["a"], difficulty: "Medium", marks: 1, explanation: "|kA| = kⁿ|A| = 2³ × 5 = 40." }),
  q("s12-math", 5, { topic: "Chain rule", type: "MCQ", text: "The derivative of sin(x²) with respect to x is:", options: opts("2x cos(x²)", "cos(x²)", "2x sin(x²)", "−2x cos(x²)"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "Chain rule: cos(x²) · 2x." }),
  q("s12-math", 7, { topic: "Definite integrals", type: "NUMERIC", text: "Evaluate ∫₀¹ 2x dx.", numeric: { value: 1, tolerance: 0 }, difficulty: "Easy", marks: 1, explanation: "[x²]₀¹ = 1." }),
  q("s12-math", 12, { topic: "Graphical method", type: "LONG", text: "Solve the following LPP graphically: Maximise Z = 3x + 2y subject to x + y ≤ 4, x ≤ 3, x ≥ 0, y ≥ 0.", answerText: "Corner points: (0,0) → 0, (3,0) → 9, (3,1) → 11, (0,4) → 8. Maximum Z = 11 at (3, 1).", difficulty: "Hard", marks: 5, explanation: "Evaluate Z at each corner of the feasible region." }),
  q("s12-math", 13, { topic: "", type: "MCQ", text: "A fair die is thrown once. The probability of getting a prime number is:", options: opts("1/2", "1/3", "2/3", "1/6"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "Primes: 2, 3, 5 ⇒ 3/6 = 1/2." }),

  // Class 9 Mathematics
  q("s9-math", 1, { topic: "", type: "MCQ", text: "Which of the following is an irrational number?", options: opts("√2", "√16", "0.25", "22/7"), correct: ["a"], difficulty: "Easy", marks: 1, explanation: "√2 cannot be written as p/q." }),
  q("s9-math", 6, { topic: "", type: "TRUE_FALSE", text: "If two lines intersect each other, the vertically opposite angles are equal.", correct: ["t"], difficulty: "Easy", marks: 1, explanation: "Vertically opposite angles theorem." }),
  q("s9-math", 10, { topic: "", type: "MCQ", text: "The area of an equilateral triangle with side 4 cm is:", options: opts("4√3 cm²", "8√3 cm²", "16 cm²", "2√3 cm²"), correct: ["a"], difficulty: "Medium", marks: 1, explanation: "(√3/4) × 4² = 4√3 cm²." }),
];

const defaultAuthor: Record<string, string> = {
  "s10-math": "t-1", "s9-math": "t-1", "s12-math": "t-1",
};

export const seedQuestions: Question[] = rawQuestions.map((r, i) => {
  const options =
    r.type === "TRUE_FALSE"
      ? TF_OPTIONS
      : r.type === "ASSERTION"
        ? AR_OPTIONS
        : r.options?.map((o, j) => (typeof o === "string" ? { id: "abcdefgh"[j], text: o } : o));
  const created = new Date(2026, 6 + (i % 3), 3 + (i % 25));
  return {
    ...r,
    id: `q-${String(i + 1).padStart(3, "0")}`,
    options,
    explanation: r.explanation ?? "",
    negative: r.negative ?? (["MCQ", "ASSERTION"].includes(r.type) ? 0.25 : 0),
    bloom: r.bloom ?? (r.difficulty === "Easy" ? "Remember" : r.difficulty === "Medium" ? "Apply" : "Analyse"),
    tags: r.tags ?? (i % 4 === 0 ? ["PYQ", "Board 2025"] : i % 5 === 0 ? ["NCERT Exemplar"] : ["NCERT"]),
    createdBy: r.createdBy ?? defaultAuthor[r.subjectId] ?? "t-1",
    createdAt: iso(created),
  };
});

/* ---------- tests ---------- */

const settings = (o: Partial<TestSettings> = {}): TestSettings => ({
  shuffleQuestions: false,
  shuffleOptions: true,
  negativeMarking: true,
  showResult: true,
  allowSolutions: true,
  fullscreen: true,
  tabSwitchLimit: 3,
  calculator: false,
  ...o,
});

const idsOf = (subjectId: string, filter: (q: Question) => boolean = () => true) =>
  seedQuestions.filter((x) => x.subjectId === subjectId && filter(x)).map((x) => x.id);

const STD_INSTRUCTIONS = `The test contains multiple sections. You can switch between sections at any time.
Each MCQ / Assertion–Reason question carries negative marking as shown with the question.
Use "Save & Next" to save your answer. Use "Mark for Review" to revisit a question later.
The timer is shown at the top. The test is submitted automatically when time runs out.
Do not switch tabs or exit full screen. Repeated violations will auto-submit your test.`;

export function buildSeedTests(now = new Date()): Test[] {
  return [
    {
      id: "test-1", title: "Pre-Board Mock Test – 1", type: "Mock Test", classId: "c-cbse-10", sectionsFor: ["A", "B", "C"], semester: 2,
      sections: [
        { id: "sec-1", title: "Mathematics", subjectId: "s10-math", questionIds: idsOf("s10-math") },
        { id: "sec-2", title: "Science", subjectId: "s10-sci", questionIds: idsOf("s10-sci") },
        { id: "sec-3", title: "English", subjectId: "s10-eng", questionIds: idsOf("s10-eng") },
        { id: "sec-4", title: "Social Science", subjectId: "s10-sst", questionIds: idsOf("s10-sst") },
      ],
      durationMin: 120, startAt: iso(shift(now, 0, -2)), endAt: iso(shift(now, 1, 6)),
      instructions: STD_INSTRUCTIONS, settings: settings(), status: "Scheduled", createdBy: "t-1", createdAt: iso(shift(now, -6)),
    },
    {
      id: "test-2", title: "Unit Test 3 – Quadratic Equations & AP", type: "Unit Test", classId: "c-cbse-10", sectionsFor: ["A", "B"], semester: 2,
      sections: [{ id: "sec-1", title: "Mathematics", subjectId: "s10-math", questionIds: idsOf("s10-math", (x) => ["s10-math-c4", "s10-math-c5", "s10-math-c3"].includes(x.chapterId)) }],
      durationMin: 40, startAt: iso(shift(now, 2, 1)), endAt: iso(shift(now, 2, 3)),
      instructions: STD_INSTRUCTIONS, settings: settings({ calculator: false }), status: "Scheduled", createdBy: "t-1", createdAt: iso(shift(now, -2)),
    },
    {
      id: "test-3", title: "Class Test – Electricity & Light", type: "Class Test", classId: "c-cbse-10", sectionsFor: ["A", "B", "C"], semester: 2,
      sections: [{ id: "sec-1", title: "Science", subjectId: "s10-sci", questionIds: idsOf("s10-sci", (x) => ["s10-sci-c9", "s10-sci-c10", "s10-sci-c11", "s10-sci-c12"].includes(x.chapterId)) }],
      durationMin: 30, startAt: iso(shift(now, -5, -3)), endAt: iso(shift(now, -5, -1)),
      instructions: STD_INSTRUCTIONS, settings: settings(), status: "Scheduled", createdBy: "t-4", createdAt: iso(shift(now, -9)),
    },
    {
      id: "test-4", title: "Mid Semester Examination", type: "Mid Semester", classId: "c-cbse-10", sectionsFor: ["A", "B", "C"], semester: 1,
      sections: [
        { id: "sec-1", title: "Mathematics", subjectId: "s10-math", questionIds: idsOf("s10-math", (x) => !["LONG", "SHORT"].includes(x.type)) },
        { id: "sec-2", title: "Science", subjectId: "s10-sci", questionIds: idsOf("s10-sci", (x) => !["LONG", "SHORT"].includes(x.type)) },
        { id: "sec-3", title: "English", subjectId: "s10-eng", questionIds: idsOf("s10-eng", (x) => !["LONG", "SHORT"].includes(x.type)) },
      ],
      durationMin: 90, startAt: iso(shift(now, -21, -4)), endAt: iso(shift(now, -21, 2)),
      instructions: STD_INSTRUCTIONS, settings: settings(), status: "Scheduled", createdBy: "t-1", createdAt: iso(shift(now, -30)),
    },
    {
      id: "test-5", title: "Quadratic Equations – Practice Quiz", type: "Practice", classId: "c-cbse-10", sectionsFor: ["A"], semester: 2,
      sections: [{ id: "sec-1", title: "Mathematics", subjectId: "s10-math", questionIds: idsOf("s10-math", (x) => x.chapterId === "s10-math-c4") }],
      durationMin: 15, startAt: iso(shift(now, 4)), endAt: iso(shift(now, 6)),
      instructions: STD_INSTRUCTIONS, settings: settings({ negativeMarking: false }), status: "Draft", createdBy: "t-1", createdAt: iso(shift(now, -1)),
    },
    {
      id: "test-6", title: "JEE Pattern Mock – PCM", type: "Mock Test", classId: "c-cbse-12s", sectionsFor: ["A", "B"], semester: 2,
      sections: [
        { id: "sec-1", title: "Physics", subjectId: "s12-phy", questionIds: idsOf("s12-phy") },
        { id: "sec-2", title: "Chemistry", subjectId: "s12-chem", questionIds: idsOf("s12-chem") },
        { id: "sec-3", title: "Mathematics", subjectId: "s12-math", questionIds: idsOf("s12-math", (x) => x.type !== "LONG") },
      ],
      durationMin: 180, startAt: iso(shift(now, 3, 2)), endAt: iso(shift(now, 3, 6)),
      instructions: STD_INSTRUCTIONS, settings: settings({ calculator: false }), status: "Scheduled", createdBy: "t-2", createdAt: iso(shift(now, -3)),
    },
  ];
}

/* ---------- attempts for completed tests ---------- */

export function buildSeedAttempts(tests: Test[], questions: Question[], students: Student[]): Attempt[] {
  const out: Attempt[] = [];
  const r = rng(7);
  const seeded = tests.filter((t) => t.id === "test-1" || t.id === "test-3" || t.id === "test-4");
  for (const t of seeded) {
    const live = t.id === "test-1";
    const eligible = students.filter((s) => s.classId === t.classId && t.sectionsFor.includes(s.section) && s.status === "Active");
    const qids = t.sections.flatMap((s) => s.questionIds);
    eligible.forEach((s, idx) => {
      // live test: the demo student still has to write it, and only some classmates have submitted
      if (live && (s.id === "st-1" || r() < 0.45)) return;
      if (idx > 3 && r() < 0.08) return; // a few absentees
      const skill = s.id === "st-1" ? 0.82 : 0.45 + r() * 0.5;
      const answers: Attempt["answers"] = {};
      const status: Record<string, QStatus> = {};
      const timeSpent: Record<string, number> = {};
      const manualMarks: Record<string, number> = {};
      for (const qid of qids) {
        const qq = questions.find((x) => x.id === qid)!;
        timeSpent[qid] = Math.round(20 + r() * 90);
        if (r() < 0.08) {
          status[qid] = "notAnswered";
          continue;
        }
        const ok = r() < skill;
        answers[qid] = isCorrectForSeed(qq, ok, r);
        status[qid] = r() < 0.06 ? "answeredMarked" : "answered";
        if (!live && (qq.type === "SHORT" || qq.type === "LONG")) manualMarks[qid] = Math.round(qq.marks * skill * 2) / 2;
      }
      const start = new Date(t.startAt);
      out.push({
        id: `att-${t.id}-${s.id}`,
        testId: t.id,
        studentId: s.id,
        answers,
        status,
        timeSpent,
        manualMarks,
        startedAt: iso(new Date(start.getTime() + idx * 20000)),
        submittedAt: iso(new Date(start.getTime() + t.durationMin * 60000 * (0.6 + r() * 0.38))),
        tabSwitches: r() < 0.15 ? 1 : 0,
      });
    });
  }
  return out;
}
