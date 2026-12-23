import type { Blueprint, Content, Item, Level, Paper, Part, QType, Question } from './types';
import { BANK, bankItem, DEFAULT_FILTER, matches, type BankItem, type RowNeed } from './bank';
import { LEVELS } from './course';
import { num, planRows, questionsOf, round, rowType, TYPE_SHORT, uid, type PlanRow } from './model';

export const newPart = (p: Partial<Part> = {}): Part => ({ id: uid('p'), text: '', marks: '', time: '', topic: '', clos: [], level: '', fw: [], response: 'type', ...p });
export const newItem = (type: QType, p: Partial<Item> = {}): Item => ({
  id: uid('i'), type, text: '', options: type === 'MCQ' ? ['', '', '', ''] : type === 'TF' ? ['True', 'False'] : [], correct: 0, answer: '',
  time: '', parts: [newPart()], mustAnswer: true, restrict: false, origin: 'hand', ...p,
});
const slotPart = (q: Question, c: Content): Part => { const m = c.map[q.key]; return newPart({ slot: q.key, marks: String(q.marks ?? ''), time: String(q.time), topic: m?.topic ?? '', clos: [...(m?.clos ?? [])], level: m?.cat[0] ?? '', fw: [...(m?.fw ?? [])] }); };

/** Empty, already mapped items for every question of the blueprint. */
export function itemsFrom(c: Content): Item[] {
  const qs = questionsOf(c.setup), out: Item[] = [];
  for (const q of qs) if (!q.group) out.push(newItem(q.type, { origin: 'blueprint', time: String(q.time), parts: [slotPart(q, c)] }));
  for (const g of new Set(qs.filter(q => q.group).map(q => q.group))) {
    const subs = qs.filter(q => q.group === g);
    out.push(newItem('CSAQ', { origin: 'blueprint', time: String(subs.reduce((a, q) => a + q.time, 0)), parts: subs.map(q => slotPart(q, c)) }));
  }
  return out;
}
export const partText = (it: Item, p: Part) => it.type === 'CSAQ' ? p.text : it.text;
export const written = (it: Item, p: Part) => partText(it, p).trim() !== '';
export const itemWritten = (it: Item) => it.parts.length > 0 && it.parts.every(p => written(it, p));
export const partLabel = (it: Item, p: Part, no: number) => it.type === 'CSAQ' ? `Q${no} (${String.fromCharCode(97 + it.parts.indexOf(p))})` : `Q${no}`;
export const itemMarks = (it: Item) => round(it.parts.reduce((a, p) => a + (num(p.marks) ?? 0), 0));
export const itemTime = (it: Item) => num(it.time) ?? 0;
export const itemCount = (c: Content) => { const q = questionsOf(c.setup); return q.filter(x => !x.group).length + new Set(q.filter(x => x.group).map(x => x.group)).size; };
export const paperTotals = (items: Item[]) => ({ items: items.length, marks: round(items.reduce((a, i) => a + itemMarks(i), 0)), time: round(items.reduce((a, i) => a + itemTime(i), 0)) });

export interface PaperRow extends PlanRow { need: RowNeed; range: string; chip: string }
/** Blueprint rows numbered the way the paper numbers its items (a CSAQ is one item). */
export function paperRows(c: Content): PaperRow[] {
  const singles = questionsOf(c.setup).filter(q => !q.group).length;
  const rows = planRows(c), per = new Map<string, number>();
  for (const r of rows) per.set(rowType(r), (per.get(rowType(r)) ?? 0) + 1);
  return rows.map(r => {
    const n = r.qs.map(q => q.group ? singles + q.group : q.num!).sort((a, b) => a - b);
    const seq = n.length > 1 && n[n.length - 1] - n[0] === n.length - 1;
    const range = `Q${seq ? `${n[0]}–${n[n.length - 1]}` : n.join(', ')}${r.sub ? ` (${r.sub})` : ''}`;
    const chip = r.sub ? (per.get(rowType(r))! > 1 ? r.qs[0].label : `CSAQ (${r.sub})`) : `${TYPE_SHORT[r.type]} · ${r.clos.join(' + ')}`;
    return { ...r, range, chip, need: { type: r.type, topic: r.topic, levels: r.levels, clos: r.clos } };
  });
}
export const findSlot = (items: Item[], slot: string) => { for (const it of items) { const p = it.parts.find(x => x.slot === slot); if (p) return { it, p }; } return null; };

const fromBank = (b: BankItem, origin: Item['origin']): Partial<Item> => ({ text: b.text, options: [...b.options], correct: Math.max(0, b.correct), answer: b.answer, origin });
const CASES = ['A library needs to store 50,000 books and let students search them by title in under a second.', 'A shop sorts 10,000 orders by time every night and looks up customers all day.', 'A clinic keeps a waiting list where urgent patients go first.'];
/** Put a question into a blueprint slot. The slot keeps its marks, time, CLO and topic. */
export function fillSlot(items: Item[], slot: string, b: BankItem | null, origin: Item['origin'], c?: Content): Item[] {
  let src = items;
  if (b && c && !findSlot(items, slot)) src = restoreSlot(items, slot, c);
  return src.map((it, n) => {
    const p = it.parts.find(x => x.slot === slot); if (!p) return it;
    const np: Part = { ...p, bankId: b?.id, level: b?.level ?? p.level };
    if (it.type === 'CSAQ') return { ...it, origin: b ? origin : it.origin, text: it.text || (b ? CASES[n % 3] : ''), parts: it.parts.map(x => x === p ? { ...np, text: b?.text ?? '' } : x), edited: undefined };
    return b ? { ...it, ...fromBank(b, origin), parts: [np], edited: undefined } : { ...it, text: '', options: it.type === 'MCQ' ? ['', '', '', ''] : it.options, answer: '', origin: 'blueprint', parts: [np] };
  });
}
/** Bring back an item or sub-question that was deleted from the paper. */
export function restoreSlot(items: Item[], slot: string, c: Content): Item[] {
  if (findSlot(items, slot)) return items;
  const fresh = itemsFrom(c), at = fresh.findIndex(i => i.parts.some(p => p.slot === slot)); if (at < 0) return items;
  const src = fresh[at], part = src.parts.find(p => p.slot === slot)!;
  const sib = src.parts.map(p => p.slot!).map(s => findSlot(items, s)?.it).find(Boolean);
  const order = questionsOf(c.setup).map(q => q.key), rank = (p: Part) => p.slot ? order.indexOf(p.slot) : 1e6;
  if (sib) return items.map(i => i === sib ? { ...i, parts: [...i.parts, part].sort((a, b) => rank(a) - rank(b)) } : i);
  const next = items.findIndex(i => i.parts[0]?.slot && rank(i.parts[0]) > rank(part)), pos = next < 0 ? items.length : next;
  return [...items.slice(0, pos), { ...src, parts: [part] }, ...items.slice(pos)];
}
/** A bank question added freely, with no blueprint row. */
export const freeItem = (b: BankItem): Item => {
  const part = newPart({ topic: b.topic, clos: [...b.clos], level: b.level, bankId: b.id, marks: '1', time: '1', text: b.type === 'CSAQ' ? b.text : '' });
  return newItem(b.type, { ...fromBank(b, 'bank'), text: b.type === 'CSAQ' ? CASES[0] : b.text, time: '1', parts: [part] });
};
export const picksOf = (items: Item[], r: PlanRow) => r.qs.map(q => findSlot(items, q.key)?.p).filter(p => p?.bankId).map(p => p!.bankId!);

/** Best suggestion for every slot of every row; never the same question twice. */
export function suggest(rows: PaperRow[], f = DEFAULT_FILTER, skip: Record<string, number> = {}) {
  const taken = new Set<string>();
  return rows.map(r => {
    const pool = matches(r.need, f, taken).sort((a, b) => a.used.length - b.used.length);
    const off = pool.length ? (skip[r.id] ?? 0) % pool.length : 0;
    const picks = [...pool.slice(off), ...pool.slice(0, off)].slice(0, r.qs.length); picks.forEach(p => taken.add(p.id));
    const usable = matches(r.need, { ...f, which: 'all' });
    return { row: r, picks, bank: usable.length, unused: usable.filter(b => !b.used.length).length };
  });
}
/** How many whole items are filled when these slots have a question. */
export const itemsFilled = (c: Content, filled: Set<string>) => itemsFrom(c).filter(i => i.parts.every(p => filled.has(p.slot!))).length;

/* ── Check against the blueprint ────────────────────────── */
export type Kind = 'missing' | 'extra' | 'different';
export interface Issue { key: string; kind: Kind; tag: string; label: string; text: string; slot?: string; itemId?: string; partId?: string; edited?: boolean; hand?: boolean; row?: string }
export function compare(items: Item[], c: Content, dropped: Record<string, string> = {}) {
  const issues: Issue[] = []; let match = 0;
  const qs = questionsOf(c.setup), slots = new Set(qs.map(q => q.key)), singles = qs.filter(q => !q.group).length;
  for (const q of qs) {
    const f = findSlot(items, q.key), m = c.map[q.key];
    if (f && written(f.it, f.p)) continue;
    const label = f ? partLabel(f.it, f.p, items.indexOf(f.it) + 1) : q.group ? `Q${singles + q.group} (${q.sub})` : q.label;
    issues.push({ key: `m-${q.key}`, kind: 'missing', tag: 'Missing', label, slot: q.key, itemId: f?.it.id, partId: f?.p.id, text: `Write a ${q.group ? 'Case question part' : TYPE_SHORT[q.type] + ' question'} for ${m?.clos.join(' + ')} · ${m?.cat.join(', ')}.` });
  }
  items.forEach((it, n) => {
    let ok = true;
    for (const p of it.parts) {
      const label = partLabel(it, p, n + 1), base = { label, itemId: it.id, partId: p.id, slot: p.slot, edited: !!it.edited, hand: !p.slot };
      if (!p.slot || !slots.has(p.slot)) {
        ok = false; const t = it.type === 'CSAQ' ? num(p.time) ?? 0 : itemTime(it);
        issues.push({ ...base, key: `e-${p.id}`, kind: 'extra', tag: 'Extra', text: `Not in the blueprint. Adds ${p.marks || 0} marks and ${t} min.${p.clos.length ? '' : ' Not mapped to a CLO yet.'}` }); continue;
      }
      if (!written(it, p)) { ok = false; continue; }
      const q = qs.find(x => x.key === p.slot)!, m = c.map[p.slot], row = m.cat.join(' or ');
      const diff = (tag: string, text: string) => { ok = false; issues.push({ ...base, key: `d-${p.id}`, kind: 'different', tag, text }); };
      if (it.type !== q.type) diff('Wrong type', `It is a ${TYPE_SHORT[it.type]}. Blueprint wants ${TYPE_SHORT[q.type]}.`);
      else if (!p.clos.length) diff('No CLO', 'Not mapped to a CLO yet.');
      else if (m.clos.some(x => !p.clos.includes(x)) || p.clos.some(x => !m.clos.includes(x))) diff('Wrong CLO', `Mapped to ${p.clos.join(' + ')}. Blueprint wants ${m.clos.join(' + ')}.`);
      else if (p.topic !== m.topic) diff('Wrong topic', `It is about ${p.topic || 'no topic'}. Blueprint wants ${m.topic}.`);
      else if (!p.level || !m.cat.includes(p.level)) { const easy = LEVELS.indexOf(p.level as Level) < LEVELS.indexOf(m.cat[0]); diff(easy ? 'Too easy' : 'Too hard', `Asks students to ${(p.level || 'do something not set').toLowerCase()}. Blueprint wants them to ${row.toLowerCase()}.`); }
      else if (num(p.marks) !== q.marks) diff('Marks', `Worth ${p.marks || 0} marks. Blueprint wants ${q.marks}.`);
    }
    if (ok && it.parts.length) match++;
  });
  return { issues: issues.map(i => ({ ...i, kept: (i.itemId && items.find(x => x.id === i.itemId)?.kept?.[i.key]) || dropped[i.key] })), match };
}
export type Compared = ReturnType<typeof compare>;

/** Put a question’s mapping, type and marks back to what its blueprint row wants. */
export function fixPart(items: Item[], partId: string, c: Content): Item[] {
  return items.map(it => {
    const p = it.parts.find(x => x.id === partId); if (!p?.slot) return it;
    const q = questionsOf(c.setup).find(x => x.key === p.slot)!, m = c.map[p.slot];
    // A question at the wrong level is replaced by one that fits, because relabelling would not change what it asks.
    const wrongLevel = !m.cat.includes(p.level as Level) && !!p.bankId;
    const taken = new Set(items.flatMap(i => i.parts.map(x => x.bankId ?? '')));
    const sub = wrongLevel ? matches({ type: q.type, topic: m.topic, levels: m.cat, clos: m.clos }, DEFAULT_FILTER, taken)[0] : undefined;
    const np: Part = { ...p, clos: [...m.clos], topic: m.topic, level: m.cat.includes(p.level as Level) ? p.level : m.cat[0], marks: String(q.marks ?? ''), ...(sub ? { bankId: sub.id } : {}) };
    if (it.type === 'CSAQ') return { ...it, edited: undefined, parts: it.parts.map(x => x === p ? { ...np, text: sub?.text ?? p.text } : x) };
    return { ...it, type: q.type, edited: undefined, ...(sub ? fromBank(sub, 'bank') : {}), options: sub ? [...sub.options] : it.type === q.type ? it.options : newItem(q.type).options, parts: [np] };
  });
}
export const removePart = (items: Item[], partId: string) => items.map(i => ({ ...i, parts: i.parts.filter(p => p.id !== partId) })).filter(i => i.parts.length);

/* ── HEBA.ai (simulated) ────────────────────────────────── */
/** Draft questions for the empty slots. Two are made slightly wrong on purpose, so the blueprint check has something real to find. */
export function hebaDraft(paper: Item[], c: Content, bankFirst: boolean, onlySlot?: string): { items: Item[]; made: string[]; review: string[] } {
  let items = paper; const made: string[] = [], review: string[] = [];
  const taken = new Set(items.flatMap(i => i.parts.map(p => p.bankId ?? '')));
  const slots = questionsOf(c.setup).map(q => q.key).filter(k => onlySlot ? k === onlySlot : !(f => f && written(f.it, f.p))(findSlot(items, k)));
  const mcq = slots.filter(k => c.map[k].topic === 'Stacks & queues'), subs = slots.filter(k => { const q = questionsOf(c.setup).find(x => x.key === k)!; return q.sub === 'b'; });
  const flawLevel = onlySlot ? '' : mcq[0] ?? '', flawClo = onlySlot ? '' : subs[0] ?? '';
  for (const k of slots) {
    const q = questionsOf(c.setup).find(x => x.key === k)!, m = c.map[k];
    const pool = matches({ type: q.type, topic: m.topic, levels: m.cat, clos: m.clos }, { ...DEFAULT_FILTER, which: bankFirst ? 'all' : 'new' }, taken).sort((a, b) => a.used.length - b.used.length);
    const b: BankItem = pool[0] ?? draftFor(q.type, m.topic, m.cat[0] ?? 'Apply', m.clos);
    taken.add(b.id); items = fillSlot(items, k, b, 'heba', c); made.push(k);
    const f = findSlot(items, k)!;
    const patch = k === flawLevel ? { level: 'Remember' as Level } : k === flawClo ? { clos: ['CLO 2.1'], topic: 'Trees', level: 'Apply' as Level } : null;
    if (patch) {
      review.push(k); const text = k === flawLevel ? 'What is a stack?' : 'Build a search tree for the titles given in the case.';
      items = items.map(it => it.id !== f.it.id ? it : { ...it, ...(it.type === 'CSAQ' ? {} : { text, options: ['A last-in, first-out list', 'A sorted list', 'A first-in, first-out list', 'A tree with one branch'], correct: 0 }), parts: it.parts.map(p => p.id === f.p.id ? { ...p, ...patch, bankId: undefined, ...(it.type === 'CSAQ' ? { text } : {}) } : p) });
    }
  }
  return { items, made, review };
}
const VERB: Record<Level, string> = { Remember: 'Name', Understand: 'Explain', Apply: 'Use', Analyse: 'Compare two uses of', Evaluate: 'Judge the use of', Create: 'Design a system based on' };
/** Used only when the bank has nothing for this row (for example a topic the coordinator added). */
const draftFor = (type: QType, topic: string, level: Level, clos: string[]): BankItem => ({
  id: uid('h'), type, topic, level, clos, text: type === 'MCQ' ? `Which statement about ${topic.toLowerCase()} is correct?` : type === 'TF' ? `${topic} can be used to solve this kind of problem.` : `${VERB[level]} ${topic.toLowerCase()} in a real situation. Give one example.`,
  options: type === 'MCQ' ? ['Statement 1 (edit this)', 'Statement 2 (edit this)', 'Statement 3 (edit this)', 'Statement 4 (edit this)'] : type === 'TF' ? ['True', 'False'] : [], correct: 0, answer: 'Draft – check the answer key.',
  difficulty: 'Medium', used: [], year: '2026–27', state: 'Approved', quality: 'good', seen: false, thisYear: false, author: 'HEBA.ai',
});

/** Share marks: from the blueprint when there is one, else total ÷ questions. */
export function equalMarks(items: Item[], c: Content | null, total: string): Item[] {
  const qs = c ? questionsOf(c.setup) : [], n = items.reduce((a, i) => a + i.parts.length, 0), each = n ? round((num(total) ?? 0) / n) : 0;
  return items.map(i => ({ ...i, parts: i.parts.map(p => ({ ...p, marks: c ? String(qs.find(q => q.key === p.slot)?.marks ?? p.marks) : String(each) })) }));
}
export function newPaper(bp: Blueprint | null, course: string, year: string, exam: string, name: string): Paper {
  const c = bp?.content;
  return { id: uid('a'), name, course, year, exam, blueprint: bp?.id, match: !!bp, items: c ? itemsFrom(c) : [], marksMode: 'equal', status: 'Draft', notes: [], updated: new Date().toISOString(), totalMarks: c?.setup.totalMarks || String(c ? paperTotals(itemsFrom(c)).marks : 100), totalTime: c?.setup.totalTime || String(c ? paperTotals(itemsFrom(c)).time : 60) };
}
export const bankSize = () => BANK.filter(b => b.state === 'Approved').length;
export const sourceText = (id?: string) => { const b = bankItem(id); return b?.used[0] ? `${b.used[0].paper} ${b.used[0].year} · ${b.used[0].q}` : ''; };

/* ── Bank picks and sections ────────────────────────────── */
export const bpShort = (b: { exam: string }) => `${b.exam === 'End Semester Exam' ? 'ESE' : b.exam} Blueprint`;
export type Picks = Record<string, string[]>;
/** Questions in this row that were written by hand (or by HEBA.ai), so the bank must not replace them. */
export const handCount = (items: Item[], r: PlanRow) => r.qs.filter(q => { const f = findSlot(items, q.key); return f && !f.p.bankId && written(f.it, f.p); }).length;
/** Make the paper hold exactly these bank picks. Picks that were there keep their place. */
export function applyPicks(items: Item[], rows: PlanRow[], picks: Picks, c: Content, origin: Item['origin'] = 'bank'): Item[] {
  let out = items;
  for (const r of rows) {
    const want = picks[r.id] ?? [], left = [...want], free: string[] = [];
    for (const q of r.qs) {
      const f = findSlot(out, q.key);
      if (f?.p.bankId && left.includes(f.p.bankId)) left.splice(left.indexOf(f.p.bankId), 1);
      else if (f?.p.bankId) { out = fillSlot(out, q.key, null, 'blueprint'); free.push(q.key); }
      else if (!f || !written(f.it, f.p)) free.push(q.key);
    }
    left.slice(0, free.length).forEach((id, i) => { out = fillSlot(out, free[i], bankItem(id) ?? null, origin, c); });
  }
  return out;
}
export const firstHalf = (t: QType) => t === 'MCQ' || t === 'TF';
/** Add an item after the last one of its half, so MCQ and T/F stay before SAQ and CSAQ. */
export function insertItem(items: Item[], it: Item, after?: string): Item[] {
  const own = after ? items.findIndex(x => x.id === after) : -1;
  const at = own >= 0 ? own + 1 : firstHalf(it.type) ? items.filter(x => firstHalf(x.type)).length : items.length;
  return [...items.slice(0, at), it, ...items.slice(at)];
}
export const sortHalves = (items: Item[]) => [...items.filter(i => firstHalf(i.type)), ...items.filter(i => !firstHalf(i.type))];
export const cloneItem = (it: Item): Item => ({ ...it, id: uid('i'), origin: 'hand', kept: undefined, edited: undefined, parts: it.parts.map(p => ({ ...p, id: uid('p'), slot: undefined, bankId: undefined })) });
