import type { Blueprint, ChangeRow, Content, Level, MapEntry, QType, Question, Setup, Sub, TypeRow } from './types';
import { courseOf, fwChip, FW_ORDER, LEVELS } from './course';

let seq = 0;
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;
export const TYPE_NAME: Record<QType, string> = { MCQ: 'MCQ', TF: 'True / False', SAQ: 'Short answer (SAQ)', CSAQ: 'CSAQ' };
export const TYPE_SHORT: Record<QType, string> = { MCQ: 'MCQ', TF: 'True / False', SAQ: 'SAQ', CSAQ: 'CSAQ' };
export const letter = (i: number) => String.fromCharCode(97 + i);
export const plural = (n: number, w = 'question') => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Whole number from a typed box, or null when empty / not a whole number. */
export const int = (s: string): number | null => /^\d+$/.test(s.trim()) ? parseInt(s, 10) : null;
/** Marks and time may be decimals (0.5). */
export const num = (s: string): number | null => /^\d+(\.\d+)?$/.test(s.trim()) ? parseFloat(s) : null;
export const round = (n: number) => Math.round(n * 100) / 100;

export const emptyEntry = (): MapEntry => ({ topic: '', clos: [], fw: [], cat: [] });
export const emptyContent = (): Content => ({
  setup: { totalQ: '', totalMarks: '', totalTime: '', mode: 'split', rows: [] },
  map: {}, targets: { clo: {}, topic: {} }, extraTopics: [], rules: { follow: true, swap: true },
});
export const newSub = (marks = '', time = ''): Sub => ({ id: uid('s'), marks, time });
export const newRow = (type: QType): TypeRow => ({ id: uid('r'), type, n: '', marks: '', time: '', groups: type === 'CSAQ' ? [[newSub()]] : [] });

/* ── Step 1 ─────────────────────────────────────────────── */
export const rowCount = (r: TypeRow) => r.type === 'CSAQ' ? r.groups.reduce((a, g) => a + g.length, 0) : int(r.n) ?? 0;
export const countQuestions = (s: Setup) => s.rows.reduce((a, r) => a + rowCount(r), 0);

/** Marks for one question when the total is split. null = can’t split yet or doesn’t divide. */
export function splitMarks(s: Setup): { each: number | null; reason: '' | 'no-total' | 'no-questions' | 'uneven'; raw: number; low: number; high: number } {
  const q = countQuestions(s), total = num(s.totalMarks);
  const base = { each: null, raw: 0, low: 0, high: 0 };
  if (!q) return { ...base, reason: 'no-questions' };
  if (total === null || total === 0) return { ...base, reason: 'no-total' };
  const raw = total / q;
  if (Number.isInteger(raw)) return { each: raw, reason: '', raw, low: raw, high: raw };
  return { each: null, reason: 'uneven', raw, low: Math.floor(raw), high: Math.ceil(raw) };
}

export const marksOf = (s: Setup, typed: string): number | null => s.mode === 'split' ? splitMarks(s).each : num(typed);

export function totals(s: Setup) {
  let marks: number | null = 0, time = 0;
  const add = (m: number | null, n: number) => { marks = marks === null || m === null ? null : marks + m * n; };
  for (const r of s.rows) {
    if (r.type === 'CSAQ') for (const g of r.groups) for (const x of g) { add(marksOf(s, x.marks), 1); time += num(x.time) ?? 0; }
    else { const n = int(r.n) ?? 0; if (n) { add(marksOf(s, r.marks), n); time += (num(r.time) ?? 0) * n; } }
  }
  return { q: countQuestions(s), marks: marks === null ? null : round(marks), time: round(time) };
}

/** Everything that still stops “Next: Map Components”, in the order to show it. */
export function setupProblems(s: Setup): string[] {
  const out: string[] = [];
  if (!s.rows.length) return ['Add at least one question type'];
  const name = (r: TypeRow) => TYPE_SHORT[r.type];
  for (const r of s.rows) {
    if (r.type !== 'CSAQ') {
      if (!int(r.n)) out.push(`${name(r)}: type how many questions`);
      if (s.mode === 'custom' && !num(r.marks)) out.push(`${name(r)}: type marks each`);
      if (!num(r.time)) out.push(`${name(r)}: type time each`);
    } else {
      if (!r.groups.length) out.push('CSAQ: type the total groups');
      const subs = r.groups.flat();
      if (s.mode === 'custom' && subs.some(x => !num(x.marks))) out.push('CSAQ: type marks for each sub-question');
      if (subs.some(x => !num(x.time))) out.push('CSAQ: type time for each sub-question');
    }
  }
  const t = totals(s), sp = splitMarks(s);
  if (s.mode === 'split' && sp.reason === 'no-total') out.push('Type total marks to continue');
  if (s.mode === 'split' && sp.reason === 'uneven') out.push('Fix the marks to continue');
  const tq = num(s.totalQ), tm = num(s.totalMarks), tt = num(s.totalTime);
  if (tq !== null && tq !== t.q) out.push(`Questions: table has ${t.q}, target is ${tq}`);
  if (tm !== null && t.marks !== null && tm !== t.marks) out.push(`Marks: table has ${t.marks}, target is ${tm}`);
  if (tt !== null && tt !== t.time) out.push(`Time: table has ${t.time} min, target is ${tt} min`);
  return out;
}

export function resizeSubs(g: Sub[], n: number): Sub[] {
  const last = g[g.length - 1];
  return n <= g.length ? g.slice(0, n) : [...g, ...Array.from({ length: n - g.length }, () => newSub(last?.marks, last?.time))];
}
export function resizeGroups(gs: Sub[][], n: number): Sub[][] {
  if (n <= gs.length) return gs.slice(0, n);
  const last = gs[gs.length - 1] ?? [newSub()];
  return [...gs, ...Array.from({ length: n - gs.length }, () => last.map(x => newSub(x.marks, x.time)))];
}
/** Switch to “Set marks myself”, starting from the split value. */
export function toCustom(s: Setup): Setup {
  const each = splitMarks(s).each;
  const v = (old: string) => each !== null ? String(each) : old;
  return { ...s, mode: 'custom', rows: s.rows.map(r => ({ ...r, marks: v(r.marks), groups: r.groups.map(g => g.map(x => ({ ...x, marks: v(x.marks) }))) })) };
}
export const typedMarks = (s: Setup) => [...new Set(s.rows.flatMap(r => r.type === 'CSAQ' ? r.groups.flat().map(x => x.marks) : [r.marks]).filter(m => num(m) !== null))];

/* ── Questions ──────────────────────────────────────────── */
export function questionsOf(s: Setup): Question[] {
  const out: Question[] = []; let n = 0, g = 0;
  for (const r of s.rows) if (r.type !== 'CSAQ')
    for (let i = 0; i < (int(r.n) ?? 0); i++) out.push({ key: `${r.id}:${i}`, label: `Q${++n}`, num: n, type: r.type, marks: marksOf(s, r.marks), time: num(r.time) ?? 0 });
  for (const r of s.rows) if (r.type === 'CSAQ')
    for (const grp of r.groups) { g++; grp.forEach((x, i) => out.push({ key: x.id, label: `CSAQ ${g} (${letter(i)})`, group: g, sub: letter(i), type: 'CSAQ', marks: marksOf(s, x.marks), time: num(x.time) ?? 0 })); }
  return out;
}

/** “Q1–Q4, Q21–Q24, CSAQ 1 (a)(b)” */
export function rangeLabel(qs: Question[]): string {
  const nums = qs.filter(q => q.num).map(q => q.num!).sort((a, b) => a - b), parts: string[] = [];
  for (let i = 0; i < nums.length;) {
    let j = i; while (nums[j + 1] === nums[j] + 1) j++;
    parts.push(j > i ? `Q${nums[i]}–Q${nums[j]}` : `Q${nums[i]}`); i = j + 1;
  }
  const groups = new Map<number, string>();
  for (const q of qs) if (q.group) groups.set(q.group, (groups.get(q.group) ?? '') + `(${q.sub})`);
  return [...parts, ...[...groups].map(([g, s]) => `CSAQ ${g} ${s}`)].join(', ');
}

/** Drop mapping of questions that no longer exist. */
export function pruneMap(c: Content): Content {
  const keep = new Set(questionsOf(c.setup).map(q => q.key));
  return { ...c, map: Object.fromEntries(Object.entries(c.map).filter(([k]) => keep.has(k))) };
}

/* ── Step 2 ─────────────────────────────────────────────── */
export type BoxTone = 'none' | 'blue' | 'done' | 'over' | 'error' | 'invalid';
export interface Box { id: string; kind: 'clo' | 'topic'; typed: string; target: number | null; count: number; pct: number | null; tone: BoxTone; done: boolean }

export const topicsOf = (course: string, c: Content) => [...courseOf(course).topics, ...c.extraTopics];

export function analyse(course: string, c: Content) {
  const qs = questionsOf(c.setup), total = qs.length;
  const e = (q: Question) => c.map[q.key] ?? emptyEntry();
  const box = (kind: 'clo' | 'topic', id: string): Box => {
    const typed = (kind === 'clo' ? c.targets.clo[id] : c.targets.topic[id]) ?? '';
    const count = qs.filter(q => kind === 'clo' ? e(q).clos.includes(id) : e(q).topic === id).length;
    const target = int(typed), bad = typed.trim() !== '' && (target === null || target > total);
    if (bad) return { id, kind, typed, target: null, count, pct: null, tone: 'invalid', done: false };
    if (target === null) return { id, kind, typed, target, count, pct: null, tone: 'none', done: false };
    const pct = target === 0 ? (count ? null : 100) : Math.round(count / target * 100);
    const over = count > target, done = kind === 'clo' ? count >= target : count === target;
    // A question has one topic, so a topic box can finish (green) or be wrong (red). CLO boxes stay blue; over is amber and allowed.
    const tone: BoxTone = over ? (kind === 'topic' ? 'error' : 'over') : kind === 'topic' && done ? 'done' : 'blue';
    return { id, kind, typed, target, count, pct, tone, done };
  };
  const clos = courseOf(course).clos.map(x => box('clo', x.id));
  const topics = topicsOf(course, c).map(t => box('topic', t));
  const boxes = [...topics, ...clos];
  const mapped = qs.filter(q => e(q).clos.length > 0);
  const noClo = qs.filter(q => !e(q).clos.length), noTopic = qs.filter(q => !e(q).topic);
  const types = (['MCQ', 'TF', 'SAQ', 'CSAQ'] as QType[]).map(t => ({ type: t, total: qs.filter(q => q.type === t).length, mapped: mapped.filter(q => q.type === t).length })).filter(t => t.total);
  const invalid = boxes.filter(b => b.tone === 'invalid'), overTopics = topics.filter(b => b.tone === 'error');
  const overClos = clos.filter(b => b.tone === 'over');
  const short = boxes.filter(b => b.target !== null && b.count < b.target);
  return {
    qs, total, clos, topics, mapped, noClo, noTopic, types, invalid, overTopics, overClos, short,
    canSave: !invalid.length, canNext: !invalid.length && !overTopics.length,
    ready: !invalid.length && !overTopics.length && !noClo.length && !noTopic.length,
  };
}
export type Analysis = ReturnType<typeof analyse>;

/** What pressing “Next: Review” does (flow chart “When can the user go to Review?”). */
export function nextStep(a: Analysis): 'blocked' | 'unmapped' | 'ask' | 'go' {
  if (!a.canNext) return 'blocked';
  if (a.noClo.length || a.noTopic.length) return 'unmapped';
  return a.short.length ? 'ask' : 'go';
}

export function boxMessages(a: Analysis): { tone: 'red' | 'amber'; text: string }[] {
  return [
    ...a.invalid.map(b => ({ tone: 'red' as const, text: int(b.typed) === null ? `${b.id}: “${b.typed}” is not a whole number. Type a number from 0 to ${a.total}.` : `${b.id}: ${b.typed} is too high. Type a number from 0 to ${a.total}, because the exam has ${plural(a.total)}.` })),
    ...a.overTopics.map(b => ({ tone: 'red' as const, text: `${b.id} has ${plural(b.count)} but its target is ${b.target}. Raise the target to ${b.count}, or remove ${plural(b.count - b.target!)}.` })),
    ...a.overClos.map(b => ({ tone: 'amber' as const, text: `${b.id} has ${plural(b.count)} – ${b.count - b.target!} more than its target of ${b.target}. That's fine. Change the target only if you want them to match.` })),
  ];
}

const DEFAULT_LEVEL: Record<QType, Level> = { MCQ: 'Understand', TF: 'Understand', SAQ: 'Apply', CSAQ: 'Analyse' };
/** Suggest a plan: keeps what is mapped, shares the rest over the topics, and sets targets to match. */
export function suggestPlan(course: string, c: Content): Content {
  const co = courseOf(course), qs = questionsOf(c.setup), topics = topicsOf(course, c), map: Content['map'] = {};
  const sample = sampleMap(course, c.setup);
  const free = qs.filter(q => !c.map[q.key]?.topic);
  const load = Object.fromEntries(topics.map(t => [t, qs.filter(q => c.map[q.key]?.topic === t).length]));
  const lastTopic = topics.includes('Problem solving') ? 'Problem solving' : topics[topics.length - 1];
  const pick = new Map<string, string>();
  for (const q of free) {
    const t = sample?.[q.key]?.topic ?? (q.type === 'CSAQ' ? lastTopic : topics.reduce((a, b) => load[b] < load[a] ? b : a));
    load[t] = (load[t] ?? 0) + 1; pick.set(q.key, t);
  }
  for (const q of qs) {
    const old = c.map[q.key] ?? emptyEntry(), s = sample?.[q.key];
    const topic = old.topic || pick.get(q.key)!;
    map[q.key] = {
      topic, clos: old.clos.length ? old.clos : s?.clos ?? [co.topicClo[topic] ?? co.clos[0].id],
      fw: old.fw.length ? old.fw : s?.fw ?? ['E2'], cat: old.cat.length ? old.cat : s?.cat ?? [DEFAULT_LEVEL[q.type]],
    };
  }
  const count = (f: (e: MapEntry) => boolean) => String(Object.values(map).filter(f).length);
  return {
    ...c, map, targets: {
      clo: Object.fromEntries(co.clos.map(x => [x.id, count(e => e.clos.includes(x.id))])),
      topic: Object.fromEntries(topics.map(t => [t, count(e => e.topic === t)])),
    },
  };
}

/** The CS101 end-semester plan drawn in the design (screen TQ-10). Fits 20 MCQ, 4 T/F, 10 SAQ and CSAQ 2 + 3. */
export function sampleMap(course: string, s: Setup): Record<string, MapEntry> | null {
  const qs = questionsOf(s), n = (t: QType) => qs.filter(q => q.type === t).length;
  const labels = qs.map(q => q.label);
  if (course !== 'cs101' || n('MCQ') !== 20 || n('TF') !== 4 || n('SAQ') !== 10 || n('CSAQ') !== 5 || !labels.includes('CSAQ 1 (b)') || !labels.includes('CSAQ 2 (c)')) return null;
  const E = (topic: string, clos: string[], fw: string[], cat: Level[]): MapEntry => ({ topic, clos, fw, cat });
  const sub: Record<string, MapEntry> = {
    '1a': E('Problem solving', ['CLO 3.1', 'CLO 2.2'], ['E2', 'CIS2.4'], ['Evaluate']),
    '1b': E('Problem solving', ['CLO 3.1'], ['CIS2.4'], ['Apply']),
    '2a': E('Problem solving', ['CLO 3.1'], ['CIS2.4'], ['Apply']),
    '2b': E('Problem solving', ['CLO 3.1'], ['CIS2.4'], ['Analyse']),
    '2c': E('Problem solving', ['CLO 3.1', 'CLO 2.2'], ['CIS2.4'], ['Create']),
  };
  const out: Record<string, MapEntry> = {}; const seen = { MCQ: 0, TF: 0, SAQ: 0 };
  for (const q of qs) {
    if (q.type === 'CSAQ') { out[q.key] = sub[`${q.group}${q.sub}`]; continue; }
    const i = ++seen[q.type];
    if (q.type === 'MCQ') out[q.key] = i <= 4 ? E('Arrays & linked lists', ['CLO 1.1'], ['KF1.1', 'CIS2.1'], ['Remember'])
      : i <= 10 ? E('Stacks & queues', ['CLO 1.2'], ['CIS2.1'], ['Apply'])
      : i <= 14 ? E('Trees', ['CLO 2.1'], ['E2'], ['Understand']) : E('Graphs', ['CLO 3.1'], ['E2'], ['Apply']);
    else if (q.type === 'TF') out[q.key] = E('Arrays & linked lists', ['CLO 1.1'], ['KF1.1'], i === 1 ? ['Understand', 'Apply'] : ['Understand']);
    else out[q.key] = i <= 5 ? E('Trees', ['CLO 2.1'], ['E2', 'CIS2.3'], ['Apply'])
      : i === 6 ? E('Trees', ['CLO 2.1', 'CLO 3.1'], ['E2', 'CIS2.3'], ['Analyse', 'Apply'])
      : E('Sorting & searching', i <= 8 ? ['CLO 2.2'] : ['CLO 2.2', 'CLO 3.1'], ['CIS2.3'], ['Analyse']);
  }
  return out;
}

/* ── Step 3, view and edit ──────────────────────────────── */
export interface Spread { label: string; qs: Question[]; pct: number }
export function spread(course: string, c: Content) {
  const qs = questionsOf(c.setup), e = (q: Question) => c.map[q.key] ?? emptyEntry();
  const mk = (label: string, f: (m: MapEntry) => boolean): Spread => { const x = qs.filter(q => f(e(q))); return { label, qs: x, pct: qs.length ? Math.round(x.length / qs.length * 100) : 0 }; };
  return {
    clo: courseOf(course).clos.map(x => mk(x.id, m => m.clos.includes(x.id))),
    topic: topicsOf(course, c).map(t => mk(t, m => m.topic === t)),
    fw: FW_ORDER.map(f => mk(fwChip(f), m => m.fw.includes(f))).filter(s => s.qs.length),
    cat: LEVELS.map(l => mk(l, m => m.cat.includes(l))),
  };
}

export interface PlanRow { id: string; clos: string[]; topic: string; levels: Level[]; type: QType; sub?: string; fw: string[]; qs: Question[]; marks: number; pct: number }
/** Questions with the same type, topic, CLOs and levels, as one row of the plan. */
export function planRows(c: Content): PlanRow[] {
  const rows = new Map<string, PlanRow>(), qs = questionsOf(c.setup), total = qs.reduce((a, q) => a + (q.marks ?? 0), 0);
  for (const q of qs) {
    const m = c.map[q.key]; if (!m) continue;
    const id = [q.type, q.sub ?? '', m.topic, m.clos.join('+'), m.cat.join('+')].join('|');
    const r = rows.get(id) ?? { id, clos: m.clos, topic: m.topic, levels: m.cat, type: q.type, sub: q.sub, fw: [], qs: [], marks: 0, pct: 0 };
    r.qs.push(q); r.marks += q.marks ?? 0; r.fw = [...new Set([...r.fw, ...m.fw])]; rows.set(id, r);
  }
  return [...rows.values()].map(r => ({ ...r, marks: round(r.marks), pct: total ? round(r.marks / total * 100) : 0 }));
}
export const rowType = (r: { type: QType; sub?: string }) => r.type === 'CSAQ' ? `CSAQ (${r.sub})` : TYPE_SHORT[r.type];
/** Share of all marks that test each CLO. A question with 2 CLOs counts in both. */
export function cloShare(course: string, c: Content) {
  const qs = questionsOf(c.setup), total = qs.reduce((a, q) => a + (q.marks ?? 0), 0);
  return courseOf(course).clos.map(x => ({ ...x, pct: total ? Math.round(qs.filter(q => c.map[q.key]?.clos.includes(x.id)).reduce((a, q) => a + (q.marks ?? 0), 0) / total * 100) : 0 }));
}

const setupLine = (c: Content) => { const t = totals(c.setup); return `${t.q} Q · ${t.marks ?? '–'} marks · ${t.time} min`; };
export function diffContent(before: Content, after: Content): ChangeRow[] {
  const name = (r: PlanRow) => `${r.clos.join(' + ') || 'No CLO'} · ${r.topic || 'No topic'} · ${r.levels.join(', ') || 'No level'} · ${rowType(r)}`;
  const a = new Map(planRows(before).map(r => [name(r), r.pct])), b = new Map(planRows(after).map(r => [name(r), r.pct]));
  const rows: ChangeRow[] = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(k), y = b.get(k); if (x === y) continue;
    rows.push({ label: k, before: x === undefined ? '–' : `${x}%`, after: y === undefined ? '–' : `${y}%`, dir: x === undefined ? 'New' : y === undefined ? 'Removed' : y > x ? 'More' : 'Less' });
  }
  const s1 = setupLine(before), s2 = setupLine(after);
  const same = s1 === s2 && JSON.stringify(before.setup.rows) === JSON.stringify(after.setup.rows);
  // Framework-only or rule-only edits don’t move marks, but they are still changes.
  const fw = (c: Content) => JSON.stringify(questionsOf(c.setup).map(q => [q.key, [...(c.map[q.key]?.fw ?? [])].sort()]));
  if (fw(before) !== fw(after)) rows.push({ label: 'Frameworks & levels', before: 'Old mapping', after: 'New mapping', dir: 'More' });
  if (JSON.stringify(before.targets) !== JSON.stringify(after.targets)) rows.push({ label: 'CLO and topic targets', before: 'Old targets', after: 'New targets', dir: 'More' });
  if (JSON.stringify(before.rules) !== JSON.stringify(after.rules)) rows.push({ label: 'Exam rules', before: 'Old rules', after: 'New rules', dir: 'More' });
  rows.push(same ? { label: `Setup (${s1})`, before: 'Same', after: 'Same', dir: 'No change' } : { label: 'Setup', before: s1, after: s2, dir: totals(after.setup).q < totals(before.setup).q ? 'Less' : 'More' });
  return rows;
}
export const realChanges = (d: ChangeRow[]) => d.filter(r => r.dir !== 'No change');

/** Copy a blueprint’s content with fresh ids, so editing the copy never touches the original. */
export function copyContent(c: Content): Content {
  const ids = new Map<string, string>(), rows = c.setup.rows.map(r => {
    const id = uid('r');
    for (let i = 0; i < (int(r.n) ?? 0); i++) ids.set(`${r.id}:${i}`, `${id}:${i}`);
    return { ...r, id, groups: r.groups.map(g => g.map(x => { const n = { ...x, id: uid('s') }; ids.set(x.id, n.id); return n; })) };
  });
  const src = structuredClone(c);
  return { ...src, setup: { ...src.setup, rows }, map: Object.fromEntries(Object.entries(src.map).filter(([k]) => ids.has(k)).map(([k, v]) => [ids.get(k)!, v])) };
}

export const bpTitle = (b: Blueprint) => `${b.exam} – Blueprint`;
