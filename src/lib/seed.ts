import type { Blueprint, Content, Notice, Paper, Setup, TypeRow, Usage } from './types';
import { emptyContent, sampleMap, suggestPlan } from './model';

const row = (id: string, type: TypeRow['type'], n: string, marks: string, time: string, groups: [string, string][][] = []): TypeRow =>
  ({ id, type, n, marks, time, groups: groups.map((g, i) => g.map(([m, t], j) => ({ id: `${id}-${i}-${j}`, marks: m, time: t }))) });
const content = (setup: Partial<Setup>): Content => { const c = emptyContent(); return { ...c, setup: { ...c.setup, mode: 'custom', ...setup } }; };

/** End Semester Exam from the design: 20 MCQ · 4 T/F · 10 SAQ · CSAQ 2 + 3 = 39 questions, 100 marks, 60 min. */
export function eseContent(mapped: boolean, p = 'ese'): Content {
  const c = content({
    totalQ: '39', totalMarks: '100', totalTime: '60', rows: [
      row(`${p}-m`, 'MCQ', '20', '1', '1'), row(`${p}-t`, 'TF', '4', '1', '1'), row(`${p}-s`, 'SAQ', '10', '4', '2'),
      row(`${p}-c`, 'CSAQ', '', '', '', [[['6', '3'], ['6', '3']], [['8', '3'], ['8', '3'], ['8', '4']]]),
    ],
  });
  if (!mapped) return c;
  c.map = sampleMap('cs101', c.setup)!;
  c.targets = { clo: { 'CLO 1.1': '8', 'CLO 1.2': '6', 'CLO 2.1': '10', 'CLO 2.2': '6', 'CLO 3.1': '14' }, topic: { 'Arrays & linked lists': '8', 'Stacks & queues': '6', Trees: '10', 'Sorting & searching': '4', 'Problem solving': '5', Graphs: '6' } };
  return c;
}

/** The 10-item ESE Blueprint used by the assessment author in Lane 7. */
export function sampleEse(): Content {
  const c = content({
    totalQ: '14', totalMarks: '100', totalTime: '60', rows: [
      row('s10-m', 'MCQ', '5', '5', '3'), row('s10-s', 'SAQ', '3', '5', '5'),
      row('s10-c', 'CSAQ', '', '', '', [[['10', '5'], ['10', '5'], ['10', '5']], [['10', '5'], ['10', '5'], ['10', '5']]]),
    ],
  });
  const m = (topic: string, clo: string, cat: 'Remember' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create', fw: string[]) => ({ topic, clos: [clo], fw, cat: [cat] });
  for (let i = 0; i < 5; i++) c.map[`s10-m:${i}`] = i < 3 ? m('Arrays & linked lists', 'CLO 1.1', 'Remember', ['KF1.1']) : m('Stacks & queues', 'CLO 1.2', 'Apply', ['CIS2.1']);
  for (let i = 0; i < 3; i++) c.map[`s10-s:${i}`] = m('Trees', 'CLO 2.1', 'Apply', ['E2']);
  for (const g of [0, 1]) {
    c.map[`s10-c-${g}-0`] = m('Sorting & searching', 'CLO 2.2', 'Analyse', ['CIS2.3']);
    c.map[`s10-c-${g}-1`] = m('Problem solving', 'CLO 3.1', 'Evaluate', ['CIS2.4']);
    c.map[`s10-c-${g}-2`] = m('Problem solving', 'CLO 3.1', 'Create', ['CIS2.4']);
  }
  return suggestPlan('cs101', c);
}

const simple = (p: string, mcq: string, saq: string, tm: string, tt: string, saqMarks: string, saqTime: string, map: boolean): Content => {
  const c = content({ totalQ: String(+mcq + +saq), totalMarks: tm, totalTime: tt, rows: [row(`${p}-m`, 'MCQ', mcq, '1', '1'), row(`${p}-s`, 'SAQ', saq, saqMarks, saqTime)].filter(r => r.n !== '0') });
  return map ? suggestPlan('cs101', c) : c;
};
const use = (n: number, by: string[]): Usage[] => by.map((b, i) => ({ id: `u${n}${i}`, name: `Batch ${'ABCDEF'[i]}`, by: b, status: i === 1 ? 'Scheduled' : 'Draft', date: i === 1 ? '12 Dec' : undefined, overrides: 0 }));

export function seedBlueprints(): Blueprint[] {
  const base = { course: 'cs101', year: '2026–27', semester: 'Semester 3', step: 3 as const, version: 1, usages: [] as Usage[] };
  const today = new Date(); today.setHours(10, 42, 0, 0);
  const full = eseContent(false, 'o26'); full.setup.rows[3].groups[0].push({ id: 'o26-c-0-2', marks: '0', time: '0' });
  full.setup.rows[3].groups = full.setup.rows[3].groups.map(g => g.map((x, i) => ({ ...x, marks: '6', time: i === 2 ? '2' : '3' }))); full.setup.totalQ = '40';
  const older = eseContent(false, 'o25'); older.setup.rows[0].n = '17'; older.setup.rows[0].time = '1'; older.setup.totalQ = '36'; older.setup.totalMarks = '97'; older.setup.totalTime = '57';
  return [
    { ...base, id: 'practical', exam: 'Practical Exam', status: 'published', content: simple('pr', '10', '5', '50', '60', '8', '10', true), usedCount: 156, updated: '2026-11-12T09:00:00', publishedOn: '2026-11-12T09:00:00', usages: use(1, ['Dr. Priya', 'Dr. Ravi', 'Dr. Anu']) },
    { ...base, id: 'midterm', exam: 'Mid-Term Exam', status: 'draft', step: 2, version: 0, content: simple('mt', '10', '10', '50', '30', '4', '2', false), usedCount: 0, updated: today.toISOString() },
    { ...base, id: 'quiz1', exam: 'Quiz 1', status: 'published', content: simple('qz', '10', '0', '10', '10', '0', '0', true), usedCount: 12, updated: '2026-09-02T09:00:00', publishedOn: '2026-09-02T09:00:00', usages: use(2, ['Dr. Anu']) },
    { ...base, id: 'ese2526', exam: 'End Semester Exam', year: '2025–26', carriedInto: '2026–27', status: 'archived', before: 'published', content: suggestPlan('cs101', full), usedCount: 0, updated: '2026-06-20T09:00:00', publishedOn: '2025-11-20T09:00:00' },
    { ...base, id: 'ese2425', exam: 'End Semester Exam', year: '2024–25', status: 'archived', before: 'published', content: suggestPlan('cs101', older), usedCount: 0, updated: '2025-06-18T09:00:00', publishedOn: '2024-11-20T09:00:00' },
    { ...base, id: 'ese10', exam: 'End Semester Exam', year: '2025–26', status: 'published', content: sampleEse(), usedCount: 2, updated: '2025-11-28T09:00:00', publishedOn: '2025-11-28T09:00:00', usages: [{ id: 'ua', name: 'Batch A', by: 'Dr. Priya', status: 'Draft', overrides: 1 }, { id: 'ub', name: 'Batch B', by: 'Dr. Ravi', status: 'Draft', overrides: 0 }] },
  ];
}
export const seedNotices = (): Notice[] => [
  { id: 'n1', text: 'Dr. Ravi asked for a Mid-Term blueprint', when: '2 hours ago', kind: 'ask', read: false },
  { id: 'n2', text: 'New academic year 2026–27 is open', when: 'Yesterday', kind: 'year', read: false },
];
export const seedPapers = (): Paper[] => [];
