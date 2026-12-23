import type { Level } from './types';

export interface Clo { id: string; text: string }
export interface Course { id: string; code: string; name: string; program: string; programShort: string; semester: string; faculty: number; clos: Clo[]; topics: string[]; topicClo: Record<string, string> }

export const COURSES: Course[] = [
  {
    id: 'cs101', code: 'CS101', name: 'Data Structures', program: 'B.Sc Computer Science', programShort: 'B.Sc CS', semester: 'Semester 3', faculty: 6,
    clos: [
      { id: 'CLO 1.1', text: 'Explain how arrays and lists store data' },
      { id: 'CLO 1.2', text: 'Use stacks and queues to solve simple problems' },
      { id: 'CLO 2.1', text: 'Build and walk through trees' },
      { id: 'CLO 2.2', text: 'Compare sorting methods' },
      { id: 'CLO 3.1', text: 'Solve a new problem using the right structure' },
    ],
    topics: ['Arrays & linked lists', 'Stacks & queues', 'Trees', 'Sorting & searching', 'Problem solving', 'Graphs'],
    topicClo: { 'Arrays & linked lists': 'CLO 1.1', 'Stacks & queues': 'CLO 1.2', Trees: 'CLO 2.1', 'Sorting & searching': 'CLO 2.2', 'Problem solving': 'CLO 3.1', Graphs: 'CLO 3.1' },
  },
  {
    id: 'cs102', code: 'CS102', name: 'Algorithms', program: 'B.Sc Computer Science', programShort: 'B.Sc CS', semester: 'Semester 4', faculty: 4,
    clos: [
      { id: 'CLO 1.1', text: 'Work out how long an algorithm takes' },
      { id: 'CLO 1.2', text: 'Use divide and conquer' },
      { id: 'CLO 2.1', text: 'Design greedy and dynamic solutions' },
    ],
    topics: ['Complexity', 'Divide & conquer', 'Greedy methods', 'Dynamic programming'],
    topicClo: { Complexity: 'CLO 1.1', 'Divide & conquer': 'CLO 1.2', 'Greedy methods': 'CLO 2.1', 'Dynamic programming': 'CLO 2.1' },
  },
];
export const courseOf = (id: string) => COURSES.find(c => c.id === id) ?? COURSES[0];
export const courseTitle = (id: string) => { const c = courseOf(id); return `${c.code} – ${c.name}`; };

export const YEARS = ['2026–27', '2025–26', '2024–25'];
export const EXAMS: Record<string, string> = {
  'End Semester Exam': 'Theory · Summative',
  'Mid-Term Exam': 'Theory · Formative',
  'Practical Exam': 'Practical · Summative',
  'Quiz 1': 'Theory · Formative',
  'Quiz 2': 'Theory · Formative',
};
export const LEVELS: Level[] = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'];

export interface FwNode { id: string; label: string; chip?: string; children?: FwNode[] }
const leaf = (id: string, label: string, chip: string): FwNode => ({ id, label, chip });
export const FRAMEWORKS: { id: string; name: string; meta: string; children: FwNode[] }[] = [
  {
    id: 'EPA', name: 'Entrustable Professional Activity (EPA)', meta: '7 layers · Version 1', children: [
      {
        id: 'S1', label: 'Stage 1: Behavior requiring corrective response', children: [
          {
            id: 'E1', label: 'EPA 1: Gather a history and perform a physical examination', chip: 'EPA 1', children: [
              leaf('KF1.1', 'KF 1.1: Obtain a complete and accurate patient history in an organized way', 'EPA 1 · KF 1.1'),
              leaf('KF1.2', 'KF 1.2: Demonstrate patient-centered interview skills', 'EPA 1 · KF 1.2'),
              leaf('KF1.3', 'KF 1.3: Demonstrate clinical reasoning in gathering focused information', 'EPA 1 · KF 1.3'),
              leaf('KF1.4', 'KF 1.4: Perform a clinically relevant, appropriately thorough physical exam', 'EPA 1 · KF 1.4'),
            ],
          },
          leaf('E2', 'EPA 2: Prioritize a differential diagnosis following a clinical encounter', 'EPA 2'),
          leaf('E3', 'EPA 3: Recommend and interpret common diagnostic and screening tests', 'EPA 3'),
          { id: 'E47', label: 'EPA 4 – EPA 7', children: [4, 5, 6, 7].map(n => leaf(`E${n}`, `EPA ${n}`, `EPA ${n}`)) },
        ],
      },
      { id: 'S2', label: 'Stage 2: Developing Behaviors', children: [1, 2, 3].map(n => leaf(`S2E${n}`, `EPA ${n}: developing`, `EPA ${n} · Stage 2`)) },
    ],
  },
  {
    id: 'ECF', name: 'EmiratesMEDs Competency Framework (ECF)', meta: '9 layers · Version 1', children: [
      { id: 'C1', label: '1: Basic Medical and General Aspects of Practical Skills', children: [leaf('BPS1.1', 'BPS 1.1: General aspects of practical skills', 'ECF · BPS 1.1')] },
      {
        id: 'C2', label: '2: Communication and Intellectual Skills', children: [
          leaf('CIS2.1', 'CIS 2.1: Applying a consultation framework', 'ECF · CIS 2.1'),
          leaf('CIS2.2', 'CIS 2.2: Establishing & maintaining rapport with patients', 'ECF · CIS 2.2'),
          leaf('CIS2.3', 'CIS 2.3: Interviewing (history taking, information gathering)', 'ECF · CIS 2.3'),
          leaf('CIS2.4', 'CIS 2.4: Imparting information to patients', 'ECF · CIS 2.4'),
        ],
      },
      { id: 'C3', label: '3: Clinical Examination and Assessment Skills', children: [leaf('CEA3.1', 'CEA 3.1: Systematic examination', 'ECF · CEA 3.1')] },
      { id: 'C4', label: '4: Diagnostic Procedural Skills', children: [leaf('DPS4.1', 'DPS 4.1: Basic diagnostic procedures', 'ECF · DPS 4.1')] },
    ],
  },
];
export const leaves = (n: FwNode): FwNode[] => n.children ? n.children.flatMap(leaves) : [n];
const CHIPS = new Map(FRAMEWORKS.flatMap(f => f.children.flatMap(leaves)).map(l => [l.id, l.chip!]));
export const fwChip = (id: string) => CHIPS.get(id) ?? id;
export const FW_ORDER = [...CHIPS.keys()];
