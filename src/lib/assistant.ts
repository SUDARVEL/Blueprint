import type { Content, Level, MapEntry, QType, Question, Setup, TypeRow } from './types';
import { courseOf, EXAMS, FRAMEWORKS, fwChip, leaves } from './course';
import { analyse, emptyContent, emptyEntry, int, newRow, newSub, num, plural, pruneMap, questionsOf, resizeGroups, rowCount, setupProblems, splitMarks, topicsOf, totals, TYPE_SHORT } from './model';

/**
 * The voice helper’s side of the conversation. It is a set of rules, not an AI model:
 * it looks for numbers, question types, topics and levels in what was said.
 * No browser code here, so all of it can be tested.
 */
export type Stage = 'exam' | 'start' | 'types' | 'subs' | 'marks' | 'time' | 'check' | 'topics' | 'levels' | 'frameworks' | 'review' | 'confirm';
export interface Talk { stage: Stage; course: string; exam: string; content: Content }
export type Effect = 'create' | 'copy' | 'publish' | 'leave' | 'edit' | 'undo';
export interface Reply { talk: Talk; say: string; /** What was understood, as short chips. */ got: string[]; ok: boolean; effect?: Effect }
/** An earlier blueprint of the same exam that can be copied. */
export interface Earlier { year: string; content: Content }
export interface Ctx { earlier?: Earlier; /** Why this exam can’t get a new blueprint. */ blocked?: (exam: string) => string | undefined; faculty: number }

/* ── Reading what was said ──────────────────────────────── */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const N = '(\\d+(?:\\.\\d+)?)';
/** “Twenty five multiple choice, half a minute” → “25 mcq , 0.5 minute” */
export function tidy(said: string): string {
  let s = ` ${said.toLowerCase()} `.replace(/[’']/g, '').replace(/[–—-]/g, ' ').replace(/(\d),(\d{3})/g, '$1$2').replace(/([a-z])\.(?=\s|[a-z]\.)/g, '$1 ').replace(/;|\n|\.(?!\d)/g, ' , ').replace(/,/g, ' , ');
  s = s.replace(/\b(\d+)\s*%/g, '$1 percent').replace(/\b(\d+)(mins?|minutes?|marks?|mcqs?|secs?)\b/g, '$1 $2');
  TENS.forEach((t, i) => { s = s.replace(new RegExp(`\\b${t}(?:\\s+(${ONES.slice(1, 10).join('|')}))?\\b`, 'g'), (_, o) => String((i + 2) * 10 + (o ? ONES.indexOf(o) : 0))); });
  ONES.forEach((o, i) => { s = s.replace(new RegExp(`\\b${o}\\b`, 'g'), String(i)); });
  s = s.replace(/\b(\d|a) hundred(?: and)?(?: (\d{1,2}))?\b/g, (_, h, r) => String((h === 'a' ? 1 : +h) * 100 + (r ? +r : 0))).replace(/\b(\d+) point (\d+)\b/g, '$1.$2');
  s = s.replace(/\b(\d+) and (?:a )?half\b/g, '$1.5').replace(/\b(\d+) (minutes?|hours?|marks?) and (?:a )?half\b/g, '$1.5 $2').replace(/\ban? (hour|minute|mark) and (?:a )?half\b/g, '1.5 $1').replace(/\bhalf (?:an? )?(hour|minute|mark)\b/g, '0.5 $1').replace(/\ban? (hour|minute|mark)\b/g, '1 $1');
  s = s.replace(/\b(\d+(?:\.\d+)?) hours?(?: (?:and )?(\d+) min(?:ute)?s?)?\b/g, (_, h, m) => `${+h * 60 + +(m ?? 0)} minutes`).replace(/\b(\d+) sec(?:ond)?s?\b/g, (_, x) => `${Math.round(+x / 60 * 100) / 100} minutes`);
  s = s.replace(/\b(?:multiple choices?|multi choice|m c qs?|mc ?qs?|mcq s)(?: questions?)?\b/g, 'mcq').replace(/\b(?:mcq|mcqs)\b(?: questions?)?/g, 'mcq');
  s = s.replace(/\b(?:c s a qs?|csa qs?|csaqs?|case (?:studies|study)|(?:clinical|case(?: based)?|combined|structured) (?:short )?(?:answers?|questions?)(?: questions?)?|cases?(?: based)?)\b(?: questions?)?/g, 'csaq');
  s = s.replace(/\b(?:true (?:and |or |slash |\/ ?)?false|t ?\/ ?f|t f)\b(?: questions?)?/g, 'tf').replace(/\b(?:s a qs?|sa qs?|saqs?|short answers?|shorts)\b(?: questions?)?/g, 'saq');
  return s.replace(/\s+/g, ' ').trim();
}
const TYPES: [QType, string][] = [['MCQ', 'mcq'], ['TF', 'tf'], ['CSAQ', 'csaq'], ['SAQ', 'saq']];
const T = '(mcq|tf|csaq|saq)';
const typeOf = (w: string) => TYPES.find(t => t[1] === w)![0];

export interface Patch { type: QType; n?: number; more?: number; marks?: number; time?: number; subs?: number[]; remove?: boolean }
export interface Heard { rows: Patch[]; all: { marks?: number; time?: number }; total: { q?: number; marks?: number; time?: number }; split: boolean }

/** Find counts, marks and time for each question type. `bare` says what a number on its own means. */
export function readSetup(said: string, bare: 'n' | 'marks' | 'time' = 'n'): Heard {
  let s = ` ${tidy(said)} `;
  const total: Heard['total'] = {}, all: Heard['all'] = {}, rows = new Map<QType, Patch>();
  const unit = (u: string) => /^mark|^point/.test(u) ? 'marks' : /^min/.test(u) ? 'time' : 'q';
  const U = '(marks?|points?|min(?:ute)?s?|questions?)';
  const takeTotal = (re: RegExp) => { s = s.replace(re, (_, a, b) => { total[unit(b)] = +a; return ' , '; }); };
  const split = /\b(split|equal|equally|evenly|divide|divided|same marks)\b/.test(s) && !/\beach\b/.test(s);
  takeTotal(new RegExp(`\\b${N} ${U} (?:in total|total|altogether|overall|in all|for the (?:whole|full|entire) (?:exam|paper|test))\\b`, 'g'));
  takeTotal(new RegExp(`\\b(?:for |with )?(?:a |the )?(?:total|totals|out of|altogether)(?: of| is| to| at)? ${N} ${U}`, 'g'));
  s = s.replace(new RegExp(`\\btotal (marks|time|questions) (?:is |are |of |to |at )?${N}`, 'g'), (_, u, v) => { total[u === 'time' ? 'time' : unit(u)] = +v; return ' , '; });
  takeTotal(new RegExp(`\\b(?:exam|paper|test|quiz)(?: that)? (?:is|of|for|has|lasts|takes|worth) (?:about |worth )?${N} ${U}`, 'g'));
  takeTotal(new RegExp(`\\b${N} (marks?|min(?:ute)?s?|questions?) (?:exam|paper|test)\\b`, 'g'));
  if (split) takeTotal(new RegExp(`\\b${N} (marks?)`, 'g'));
  s = s.replace(/\b(?:add|another) (\d+) (?!more|extra)/g, '$1 more ');
  // CSAQ first: “2 csaq with 2 and 3 parts”
  s = s.replace(/(?:\b(\d+)(?: more)?(?: groups?(?: of)?)? )?csaq(?: groups?)? ,? ?(?:(?:each )?(?:with|having|has|have|of) )?(?:each )?((?:\d+ ?(?:,|and|plus|\+)? ?)+)(?:sub ?questions?|subs?|parts?|sub parts?)(?: each| in each)?/g, (_, n, l) => {
    const subs = (l.match(/\d+/g) ?? []).map(Number); rows.set('CSAQ', { type: 'CSAQ', subs, n: n ? +n : subs.length > 1 ? subs.length : undefined }); return ' , csaq ';
  });
  // “2 marks for mcq 5 marks for saq” and “20 mcq 2 marks 5 saq 5 marks” come without commas from speech.
  s = s.replace(new RegExp(`(?<=\\S )(?=${N} (?:marks? |minutes? )?(?:each )?(?:for|on) (?:the |all |every )?${T}\\b)`, 'g'), ', ');
  const typeFirst = new RegExp(`^ ?(?:\\D*?)${T}\\b[^\\d,]*\\d`).test(s);
  if (!typeFirst) s = s.replace(new RegExp(`(?<=\\S )(?=\\d+ (?:more |extra )?(?:\\d+(?:\\.\\d+)? marks? )?(?:groups? of )?${T}\\b)`, 'g'), ', ');
  else s = s.replace(new RegExp(`(\\d(?: (?:marks?|minutes?|mins?|min|each|and))*) (?=${T}\\b)`, 'g'), '$1 , ');
  let wait: QType[] = [], last: QType[] = [];
  for (const raw of s.split(',')) {
    let c = ` ${raw.trim()} `; if (!c.trim()) continue;
    const here = [...c.matchAll(new RegExp(`\\b${T}\\b`, 'g'))].map(m => typeOf(m[1])), remove = /\b(remove|delete|drop|without|no|skip|dont want|take out)\b/.test(c);
    const p: Omit<Patch, 'type'> = {};
    c = c.replace(new RegExp(`${N} (?:marks?|points?)`), (_, v) => { p.marks = +v; return ' '; }).replace(/(?:marks?|points?)(?: each| to| of| is| at)* (\d+(?:\.\d+)?)/, (_, v) => { p.marks ??= +v; return ' '; });
    c = c.replace(new RegExp(`${N} (?:minutes?|mins?|min)\\b`), (_, v) => { p.time = +v; return ' '; }).replace(/(?:time|minutes?)(?: each| to| of| is| at)* (\d+(?:\.\d+)?)/, (_, v) => { p.time ??= +v; return ' '; });
    const add = c.match(/\b(\d+) (?:more|extra)\b/), left = c.match(new RegExp(N));
    if (add && here.length) p.more = +add[1];
    else if (left) { const count = here.length && new RegExp(`\\b\\d+ (?:groups? of )?${T}\\b`).test(c); if (count || bare === 'n') p.n = +left[1]; else p[bare] ??= +left[1]; }
    if (here.length && remove) { here.forEach(t => rows.set(t, { type: t, remove: true })); continue; }
    if (p.n === undefined && p.more === undefined && p.marks === undefined && p.time === undefined) { if (here.length) { here.forEach(t => rows.has(t) || rows.set(t, { type: t })); wait.push(...here); last = here; } continue; }
    const each = /\b(all|every|everything|each question|both)\b/.test(c) || /\bthe rest\b/.test(c), counted = p.n !== undefined || p.more !== undefined, to = counted && here.length ? here : [...wait, ...here].length ? [...new Set([...wait, ...here])] : each ? [] : last;
    if (!to.length) { if (p.marks !== undefined) all.marks = p.marks; if (p.time !== undefined) all.time = p.time; continue; }
    // A count belongs to one type; marks and time can be shared.
    for (const t of to) { const o = rows.get(t) ?? { type: t }; if (counted) { if (to.length === 1) { o.n = p.n ?? o.n; o.more = p.more ?? o.more; } } if (p.marks !== undefined) o.marks = p.marks; if (p.time !== undefined) o.time = p.time; rows.set(t, o); }
    last = to; wait = [];
  }
  return { rows: [...rows.values()], all, total, split };
}

const words = (t: string) => t.toLowerCase().split(/\s*&\s*|\s+and\s+/).flatMap(p => { const w = p.trim(); return [w, w.replace(/s$/, ''), ...(w.includes(' ') ? [w.split(' ')[0].replace(/s$/, '')] : [])]; }).filter(w => w.length > 3);
/** Which topics a phrase names, in the order they were said. */
export function topicsIn(text: string, topics: string[]): string[] {
  return topics.map(t => ({ t, i: Math.min(...[t.toLowerCase(), ...words(t)].map(w => { const i = text.search(new RegExp(`\\b${w.replace(/[^a-z0-9 ]/g, '.')}`)); return i < 0 ? 1e9 : i; })) })).filter(x => x.i < 1e9).sort((a, b) => a.i - b.i).map(x => x.t);
}
export interface TopicWish { fixed: Record<string, number>; even: boolean }
export function readTopics(said: string, topics: string[], total: number): TopicWish | null {
  const s = tidy(said).replace(/ (?=\d+ (?:percent |questions? )?(?:on|from|about|for|of)\b)/g, ' , ').replace(/ and (?=\d)/g, ' , '), fixed: Record<string, number> = {};
  let wait: string[] = [];
  for (const c of s.split(',')) {
    const here = topicsIn(c, topics), rest = /\b(rest|others?|remaining|left)\b/.test(c), n = c.match(/\b(\d+)( percent)?/);
    if (/\b(no|skip|without|not|leave out|remove)\b/.test(c) && here.length && !n) { here.forEach(t => { fixed[t] = 0; }); continue; }
    if (!here.length || (rest && !n)) continue;
    if (!n) { wait.push(...here); continue; }
    // “6 on trees and graphs” is ambiguous, so the number is shared out.
    const list = [...new Set([...wait, ...here])], v = n[2] ? Math.round(total * +n[1] / 100) : +n[1], each = /\beach\b/.test(c); wait = [];
    // “trees 6 graphs 4” without a comma
    const nums = c.match(/\d+/g)!.map(Number);
    if (nums.length === list.length && list.length > 1 && !n[2]) list.forEach((t, i) => { fixed[t] = nums[i]; });
    else list.forEach((t, i) => { fixed[t] = each ? v : Math.floor(v / list.length) + (i < v % list.length ? 1 : 0); });
  }
  if (!Object.keys(fixed).length && wait.length) {
    // “only trees and graphs” and “more on trees” name topics without numbers.
    if (/\b(only|just)\b/.test(s)) topics.forEach(t => { if (!wait.includes(t)) fixed[t] = 0; });
    else if (/\b(more|most|mostly|mainly|focus|extra)\b/.test(s)) new Set(wait).forEach(t => { fixed[t] = Math.floor(total * Math.min(.3, .6 / wait.length)); });
  }
  const even = /\b(even|evenly|equal|equally|spread|suggest|you (?:choose|decide|pick)|auto|automatic|automatically|any|share|balanced?|all topics|same)\b/.test(s);
  return Object.keys(fixed).length || even || yes(said) ? { fixed, even } : null;
}
const LEVEL_WORDS: [Level, RegExp][] = [['Remember', /\b(remember\w*|recall\w*|easy|memor\w+)\b/], ['Understand', /\b(understand\w*|comprehen\w+)\b/], ['Apply', /\b(apply\w*|application|applied|medium)\b/], ['Analyse', /\b(analy\w+|hard|difficult)\b/], ['Evaluate', /\b(evaluat\w+|judge)\b/], ['Create', /\b(creat\w+|design)\b/]];
export function readLevels(said: string): Partial<Record<QType | 'all', Level>> {
  const out: Partial<Record<QType | 'all', Level>> = {}, s = tidy(said).replace(new RegExp(` (?:and )?(?=${T}\\b)`, 'g'), ' , ');
  let wait: QType[] = [];
  for (const c of s.split(',')) {
    const here = [...c.matchAll(new RegExp(`\\b${T}\\b`, 'g'))].map(m => typeOf(m[1])), l = LEVEL_WORDS.find(([, re]) => re.test(c))?.[0];
    if (!l) { wait.push(...here); continue; }
    const to = [...wait, ...here]; if (to.length) to.forEach(t => { out[t] = l; }); else out.all = l; wait = [];
  }
  return out;
}
export const yes = (s: string) => /^\W*(yes|yeah|yep|yup|ok|okay|sure|correct|right|perfect|good|great|fine|looks good|sounds good|go ahead|go on|continue|next|proceed|confirm|keep it|keep them|keep|do it|please do|thats? (right|correct|fine|good)|that is (right|correct|fine|good))\b/i.test(s.replace(/[’']/g, ''));
export const no = (s: string) => /^\W*(no|nope|not yet|dont|do not|cancel|wait|stop|later)\b/i.test(s.replace(/[’']/g, ''));
export function examIn(said: string): string | undefined {
  const s = tidy(said);
  if (/\bquiz\b/.test(s)) return /\b(2|second|two)\b/.test(s) ? 'Quiz 2' : /\b(1|first|one)\b/.test(s) ? 'Quiz 1' : undefined;
  return /\b(end ?sem\w*|semester|final|finals|ese|end term)\b/.test(s) ? 'End Semester Exam' : /\b(mid ?\w*)\b/.test(s) ? 'Mid-Term Exam' : /\b(practicals?|lab)\b/.test(s) ? 'Practical Exam' : undefined;
}

/* ── Changing the blueprint ─────────────────────────────── */
const str = (n: number) => String(Math.round(n * 100) / 100);
const MAX = 200;
export function applySetup(c: Content, h: Heard): { content: Content; got: string[]; needSubs: boolean; trouble?: string } {
  let s: Setup = structuredClone(c.setup); const got: string[] = []; let needSubs = false;
  const custom = () => { if (s.mode === 'split') { const e = splitMarks(s).each; s = { ...s, mode: 'custom', rows: s.rows.map(r => ({ ...r, marks: e ? str(e) : r.marks, groups: r.groups.map(g => g.map(x => ({ ...x, marks: e ? str(e) : x.marks }))) })) }; } };
  if (!c.setup.rows.length && s.mode === 'split' && !h.split) s.mode = 'custom';
  for (const p of h.rows) {
    const name = TYPE_SHORT[p.type]; let r: TypeRow | undefined = s.rows.find(x => x.type === p.type);
    if (p.remove || p.n === 0) { if (r) { s.rows = s.rows.filter(x => x !== r); got.push(`${name} removed`); } continue; }
    if (!r) { if (p.n === undefined && p.more === undefined && !p.subs) continue; r = newRow(p.type); if (r.type === 'CSAQ') r.groups = []; s.rows = TYPES_ORDER.flatMap(t => [...s.rows, r!].filter(x => x.type === t)); }
    const bit: string[] = [], n = p.more !== undefined ? (r.type === 'CSAQ' ? r.groups.length : int(r.n) ?? 0) + p.more : p.n;
    if (n !== undefined && (n > MAX || !Number.isInteger(n))) return { content: c, got: [], needSubs: false, trouble: `${n} ${name} is more than I can add. Say a whole number up to ${MAX}.` };
    if (r.type !== 'CSAQ') { if (n !== undefined) { r.n = str(n); bit.push(str(n)); } if (p.marks !== undefined) { custom(); r = s.rows.find(x => x.type === p.type)!; r.marks = str(p.marks); } if (p.time !== undefined) r.time = str(p.time); }
    else {
      const old = r.groups[0]?.[0];
      if (n !== undefined) { r.groups = resizeGroups(r.groups, n); bit.push(plural(n, 'group')); if (!p.subs && !old) needSubs = true; }
      if (p.subs) { const count = n ?? Math.max(r.groups.length, 1); r.groups = Array.from({ length: count }, (_, i) => Array.from({ length: Math.min(26, p.subs![i] ?? p.subs![p.subs!.length - 1]) }, (_x, j) => r!.groups[i]?.[j] ?? newSub(old?.marks, old?.time))); needSubs = false; bit.push(`${r.groups.map(g => g.length).join(' + ')} sub-questions`); }
      if (p.marks !== undefined) { custom(); r = s.rows.find(x => x.type === p.type)!; r.groups = r.groups.map(g => g.map(x => ({ ...x, marks: str(p.marks!) }))); }
      if (p.time !== undefined) r.groups = r.groups.map(g => g.map(x => ({ ...x, time: str(p.time!) })));
    }
    if (p.marks !== undefined) bit.push(plural(p.marks, 'mark')); if (p.time !== undefined) bit.push(`${p.time} min`);
    if (bit.length) got.push(`${name}: ${bit.join(' · ')}`);
  }
  const each = (k: 'marks' | 'time', v: number) => { if (k === 'marks') custom(); s.rows = s.rows.map(r => ({ ...r, [k]: str(v), groups: r.groups.map(g => g.map(x => ({ ...x, [k]: str(v) }))) })); };
  if (s.rows.length) { if (h.all.marks !== undefined) { each('marks', h.all.marks); got.push(`All: ${plural(h.all.marks, 'mark')}`); } if (h.all.time !== undefined) { each('time', h.all.time); got.push(`All: ${h.all.time} min`); } }
  if (h.total.q !== undefined) { s.totalQ = str(h.total.q); got.push(`Total ${plural(h.total.q)}`); }
  if (h.total.marks !== undefined) { s.totalMarks = str(h.total.marks); got.push(`Total ${plural(h.total.marks, 'mark')}`); }
  if (h.total.time !== undefined) { s.totalTime = str(h.total.time); got.push(`Total ${h.total.time} min`); }
  if (h.split && (h.total.marks !== undefined || s.totalMarks)) { s.mode = 'split'; got.push('Marks split equally'); }
  return { content: pruneMap({ ...c, setup: s }), got, needSubs };
}
const TYPES_ORDER: QType[] = ['MCQ', 'TF', 'SAQ', 'CSAQ'];

const LEVEL_OF: Record<QType, Level> = { MCQ: 'Understand', TF: 'Remember', SAQ: 'Apply', CSAQ: 'Analyse' };
/** Give every question a topic, the CLO that topic tests and a level, so each topic gets the number asked for. */
export function shareTopics(course: string, c: Content, fixed: Record<string, number>): { content: Content; counts: Record<string, number> } | { trouble: string } {
  const qs = questionsOf(c.setup), topics = topicsOf(course, c), sum = Object.values(fixed).reduce((a, b) => a + b, 0), free = topics.filter(t => fixed[t] === undefined);
  if (sum > qs.length) return { trouble: `That adds up to ${sum}, but the exam has ${plural(qs.length)}. Say the numbers again, a bit lower.` };
  const rest = qs.length - sum;
  if (rest && !free.length) return { trouble: `That covers ${sum} of ${plural(qs.length)}. Tell me which topic gets the other ${rest}.` };
  const counts = Object.fromEntries(topics.map(t => { const i = free.indexOf(t); return [t, fixed[t] ?? Math.floor(rest / free.length) + (i < rest % free.length ? 1 : 0)]; }));
  // Deal questions out to whichever topic is furthest from its number, so each topic gets a mix of types.
  const got: Record<string, number> = Object.fromEntries(topics.map(t => [t, 0])), map: Content['map'] = {}, co = courseOf(course);
  for (const q of qs) {
    const t = topics.filter(x => got[x] < counts[x]).reduce((a, b) => (counts[b] - got[b]) / counts[b] > (counts[a] - got[a]) / counts[a] ? b : a); got[t]++;
    map[q.key] = { topic: t, clos: [co.topicClo[t] ?? co.clos[0].id], fw: c.map[q.key]?.fw ?? [], cat: c.map[q.key]?.cat.length ? c.map[q.key].cat : [LEVEL_OF[q.type]] };
  }
  return { content: retarget(course, { ...c, map }), counts };
}
/** Targets follow the plan, so the numbers on the Map page always agree. */
export function retarget(course: string, c: Content): Content {
  const l = Object.values(c.map), n = (f: (e: MapEntry) => boolean) => String(l.filter(f).length);
  return { ...c, targets: { clo: Object.fromEntries(courseOf(course).clos.map(x => [x.id, n(e => e.clos.includes(x.id))])), topic: Object.fromEntries(topicsOf(course, c).map(t => [t, n(e => e.topic === t)])) } };
}
/** Move one question from the biggest topic to a topic of every CLO that has none. */
export function coverClos(course: string, c: Content): Content {
  let out = c; const co = courseOf(course);
  for (const clo of co.clos) {
    const a = analyse(course, out); if (a.clos.find(b => b.id === clo.id)!.count) continue;
    const topic = topicsOf(course, out).find(t => co.topicClo[t] === clo.id), alone = (q: Question) => out.map[q.key].clos.every(x => a.clos.find(b => b.id === x)!.count < 2);
    const big = [...a.topics].sort((x, y) => y.count - x.count), q = big.flatMap(t => [...a.qs].reverse().filter(x => out.map[x.key]?.topic === t.id)).find(x => !alone(x));
    if (!topic || !q) continue;
    out = { ...out, map: { ...out.map, [q.key]: { ...out.map[q.key], topic, clos: [clo.id] } } };
  }
  return retarget(course, out);
}
const eachMap = (c: Content, f: (e: MapEntry, q: Question) => MapEntry): Content => ({ ...c, map: Object.fromEntries(questionsOf(c.setup).map(q => [q.key, f(c.map[q.key] ?? emptyEntry(), q)])) });

/* ── The conversation ───────────────────────────────────── */
export const stageNo = (s: Stage) => ({ exam: 0, start: 0, types: 1, subs: 1, marks: 1, time: 1, check: 1, topics: 2, levels: 2, frameworks: 2, review: 3, confirm: 3 })[s];
const list = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
const missing = (s: Setup, k: 'marks' | 'time') => s.rows.filter(r => r.type === 'CSAQ' ? r.groups.flat().some(x => !num(x[k])) : !num(r[k])).map(r => r.type);
const called = (t: QType) => t === 'TF' ? 'True / False' : t;
const uncovered = (t: Talk) => analyse(t.course, t.content).clos.filter(b => !b.count).map(b => b.id);

/** The first thing that is still open. Also used to carry on with a draft made earlier. */
export function nextStage(t: Talk): Stage {
  if (!t.exam) return 'exam';
  const s = t.content.setup;
  if (!s.rows.length || s.rows.some(r => !rowCount(r))) return 'types';
  if (s.mode === 'custom' && missing(s, 'marks').length) return 'marks';
  if (s.mode === 'split' && splitMarks(s).reason) return 'marks';
  if (missing(s, 'time').length) return 'time';
  return 'check';
}
const afterCheck = (t: Talk): Stage => analyse(t.course, t.content).ready ? 'review' : 'topics';
export const setupLine = (c: Content) => { const t = totals(c.setup); return `${plural(t.q)}, ${t.marks ?? '–'} marks, ${t.time} minutes`; };

/** The question for a stage. */
export function ask(t: Talk, ctx: Ctx): string {
  const c = t.content, s = c.setup, a = analyse(t.course, c);
  switch (t.stage) {
    case 'exam': return `Which exam is this for? ${list(Object.keys(EXAMS)).replace(/ and (?=[^,]*$)/, ' or ')}?`;
    case 'start': return `You made one for this exam in ${ctx.earlier!.year}: ${setupLine(ctx.earlier!.content)}. Shall I copy it, or start new?`;
    case 'types': return 'What types of questions, and how many of each? For example, “20 MCQs and 5 short answers”.';
    case 'subs': return 'How many sub-questions in each CSAQ? For example, “2 and 3”, or “3 each”.';
    case 'marks': {
      const sp = splitMarks(s);
      if (s.mode === 'split' && sp.reason === 'uneven') return `${s.totalMarks} marks can’t be split evenly over ${plural(a.total)}. Say “${sp.low * a.total} marks” or “${sp.high * a.total} marks”, or give marks for each type.`;
      return `How many marks for each${missing(s, 'marks').length ? ` ${list(missing(s, 'marks').map(called))} question` : ''}?${s.rows.some(r => r.type === 'CSAQ') ? ' For CSAQ, that is per sub-question.' : ''} You can also say “split 100 marks equally”.`;
    }
    case 'time': return `How many minutes for each ${list(missing(s, 'time').map(called))} question?`;
    case 'check': { const p = setupProblems(s); return p.length ? `Something doesn’t match. ${p[0].replace('min', 'minutes')}. Say “use the table”, or tell me what to change.` : `That makes ${setupLine(c)}. Is that right?`; }
    case 'topics': return `Now the topics. This course has ${list(topicsOf(t.course, c))}. Shall I spread the ${plural(a.total)} evenly, or do you want more on some?`;
    case 'levels': return `How hard should they be? I set ${list(a.types.map(x => `${called(x.type)} to ${levelNow(c, x.type)}`))}. Keep that, or tell me a level for each type.`;
    case 'frameworks': return 'Do you want to link a framework, like EPA 2? This is optional, so you can say skip.';
    case 'review': { const u = uncovered(t); return a.noTopic.length || a.noClo.length ? `${plural(a.noTopic.length || a.noClo.length)} still need a topic. Shall I spread them evenly?` : u.length ? `${list(u)} ${u.length > 1 ? 'have' : 'has'} no questions yet, and every CLO needs one. Shall I fix that?` : `Everything adds up: ${setupLine(c)}, and all ${a.clos.length} CLOs are covered. Shall I publish it, or keep it as a draft?`; }
    case 'confirm': return `Once it’s published, all ${ctx.faculty} faculty can use it. Say “yes, publish” to go ahead.`;
  }
}
const levelNow = (c: Content, t: QType) => { const n = new Map<string, number>(); questionsOf(c.setup).filter(q => q.type === t).forEach(q => c.map[q.key]?.cat.forEach(l => n.set(l, (n.get(l) ?? 0) + 1))); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? LEVEL_OF[t]; };

/** Tap-to-answer buttons. Each one is sent as if it had been said. */
export function quick(t: Talk, ctx: Ctx): string[] {
  const c = t.content, s = c.setup;
  switch (t.stage) {
    case 'exam': return Object.keys(EXAMS).filter(e => !ctx.blocked?.(e));
    case 'start': return ['Copy it', 'Start new'];
    case 'types': return ['20 MCQs and 5 short answers', '10 MCQs and 5 True / False', '20 MCQs, 4 True / False, 10 SAQs and 2 CSAQs with 2 and 3 parts'];
    case 'subs': return ['2 each', '3 each', '2 and 3'];
    case 'marks': { const sp = splitMarks(s), q = totals(s).q; return s.mode === 'split' && sp.reason === 'uneven' ? [`${sp.low * q} marks`, `${sp.high * q} marks`].filter(x => !x.startsWith('0 ')) : [list(missing(s, 'marks').map(x => `${called(x)} ${{ MCQ: 2, TF: 1, SAQ: 5, CSAQ: 5 }[x]}`)).replace(' and ', ', '), '2 marks each for all', `Split ${q * 2} marks equally`]; }
    case 'time': return [list(missing(s, 'time').map(x => `${called(x)} ${{ MCQ: 1, TF: 1, SAQ: 3, CSAQ: 5 }[x]}`)).replace(' and ', ', '), '1 minute each for all', '2 minutes each for all'];
    case 'check': return setupProblems(s).length ? ['Use the table'] : ['Yes, that’s right', 'Add 5 more MCQs'];
    case 'topics': { const tt = topicsOf(t.course, c), n = Math.max(1, Math.round(totals(s).q * .3)); return ['Spread them evenly', `${n} on ${tt[2] ?? tt[0]}, rest evenly`, `No ${tt[tt.length - 1].toLowerCase()}`]; }
    case 'levels': return ['Keep that', s.rows.length > 1 ? `${called(s.rows[0].type)} remember, ${called(s.rows[1].type)} apply` : 'All apply', 'All understand'];
    case 'frameworks': return ['Skip', 'EPA 2', 'EPA 1'];
    case 'review': return uncovered(t).length || !analyse(t.course, c).ready ? ['Yes, fix it', 'Keep as draft'] : ['Publish', 'Keep as draft', 'Change something'];
    case 'confirm': return ['Yes, publish', 'Not yet'];
  }
}
const HELP: Record<Stage, string> = {
  exam: 'Say the name of the exam, like “Quiz 2”.', start: 'Say “copy it” or “start new”.', types: 'Say a number and a type, like “10 MCQs”. I know MCQ, True / False, short answer and CSAQ.', subs: 'Say a number, like “3 each”.',
  marks: 'Say a type and a number, like “MCQs 2, short answers 5”.', time: 'Say a type and minutes, like “MCQs 1 minute”.', check: 'Say “yes”, or a change like “make it 15 MCQs”.', topics: 'Say “spread them evenly”, or a number and a topic, like “6 on trees, rest evenly”.',
  levels: 'Levels are Remember, Understand, Apply, Analyse, Evaluate and Create. Say “keep that”, or “MCQs remember”.', frameworks: 'Say “skip”, or a framework like “EPA 2”.', review: 'Say “publish”, “keep as draft”, or a change like “8 on trees, rest evenly”.', confirm: 'Say “yes, publish” or “not yet”.',
};
const FW = FRAMEWORKS.flatMap(f => f.children.flatMap(leaves));

/** Answer one thing the coordinator said. */
export function respond(t: Talk, said: string, ctx: Ctx): Reply {
  const s = tidy(said), c = t.content;
  const go = (stage: Stage, got: string[], lead = '', content = c, effect?: Effect): Reply => { const talk = { ...t, stage, content }; return { talk, got, ok: true, effect, say: [lead, ask(talk, ctx)].filter(Boolean).join(' ') }; };
  const huh = (lead = 'Sorry, I didn’t get that.'): Reply => ({ talk: t, got: [], ok: false, say: `${lead} ${HELP[t.stage]}` });
  const stay = (say: string, effect?: Effect): Reply => ({ talk: t, got: [], ok: true, effect, say });

  if (!s) return huh('I didn’t hear anything.');
  if (/^(undo|go back|take that back|scratch that)\b/.test(s)) return stay('', 'undo');
  if (/\b(repeat|say (?:that|it) again|what did you say|pardon|come again)\b/.test(s)) return stay(ask(t, ctx));
  if (/^(help|what can i say|what do i say|i dont know|not sure|examples?)\b/.test(s)) return stay(HELP[t.stage]);
  if (t.exam && t.stage !== 'start') {
    if (/\b(start over|start again|clear (?:it|everything)|reset)\b/.test(s)) return go('types', ['Started again'], 'Okay, starting again.', emptyContent());
    if (/\b(by hand|manually|myself|open (?:the )?(?:table|form|setup|map))\b/.test(s)) return stay('Opening the page. Everything so far is saved.', 'edit');
    if (/\b(keep (?:it )?as (?:a )?draft|save (?:it )?(?:as )?(?:a )?draft|finish later|stop here|save and (?:exit|close))\b/.test(s)) return stay('Saved as a draft. You can carry on any time.', 'leave');
    if (/\b(whats left|what is left|summary|summari[sz]e|where are we|read it back)\b/.test(s)) return stay(`So far: ${c.setup.rows.length ? setupLine(c) : 'nothing yet'}. ${ask(t, ctx)}`);
  }
  const place = (): Reply | null => {
    const wish = readTopics(said, topicsOf(t.course, c), totals(c.setup).q); if (!wish) return null;
    const r = shareTopics(t.course, c, wish.fixed); if ('trouble' in r) return huh(r.trouble);
    const stage: Stage = t.stage === 'topics' ? 'levels' : 'review';
    return go(stage, Object.entries(r.counts).filter(([k, n]) => n || wish.fixed[k] === 0).map(([k, n]) => `${k}: ${n}`), 'Done. Each question also got the CLO its topic tests.', r.content);
  };
  const setup = (bare: 'n' | 'marks' | 'time' = 'n'): Reply | null => {
    const h = readSetup(said, bare); if (t.stage === 'marks' && !h.rows.length && h.total.marks === undefined && c.setup.mode === 'split' && h.all.marks !== undefined) { h.total.marks = h.all.marks; h.all = {}; h.split = true; }
    const r = applySetup(c, h); if (r.trouble) return huh(r.trouble); if (!r.got.length) return null;
    const talk = { ...t, content: r.content };
    if (!r.content.setup.rows.length) return go('types', r.got, 'I noted the totals.', r.content);
    if (r.needSubs) return go('subs', r.got, 'Got it.', r.content);
    const next = nextStage(talk), late = stageNo(t.stage) > 1;
    // A late change adds questions without a topic, so go back to the first open point.
    return go(next === 'check' && late ? afterCheck(talk) : next, r.got, 'Got it.', r.content);
  };

  switch (t.stage) {
    case 'exam': {
      const e = examIn(said) ?? Object.keys(EXAMS).find(x => said.toLowerCase().includes(x.toLowerCase())); if (!e) return /\bquiz\b/.test(s) ? huh('Which quiz, 1 or 2?') : huh();
      const b = ctx.blocked?.(e); if (b) return { talk: t, got: [], ok: false, say: b };
      return { talk: { ...t, exam: e }, got: [e], ok: true, effect: 'create', say: '' };
    }
    case 'start': return /\b(new|fresh|scratch|empty|blank|start)\b/.test(s) || no(said) ? go('types', ['New blueprint'], 'Okay, a new one.') : /\b(copy|use|same|last year|existing)\b/.test(s) || yes(said) ? { ...stay('', 'copy'), got: [`Copied from ${ctx.earlier!.year}`] } : huh();
    case 'types': return setup() ?? huh();
    case 'subs': {
      const n = (s.match(/\d+/g) ?? []).map(Number).filter(x => x > 0 && x <= 26), g = c.setup.rows.find(r => r.type === 'CSAQ')?.groups.length ?? 1; if (!n.length) return huh();
      if (/\b(mcq|tf|saq)\b/.test(s)) return setup() ?? huh();
      const r = applySetup(c, { rows: [{ type: 'CSAQ', n: g, subs: n }], all: {}, total: {}, split: false }); return go(nextStage({ ...t, content: r.content }), r.got, 'Got it.', r.content);
    }
    case 'marks': return setup('marks') ?? huh();
    case 'time': return setup('time') ?? huh();
    case 'check': {
      const p = setupProblems(c.setup);
      if (/\b(use|keep|match|follow) (?:the )?(?:table|total|new|them)/.test(s) || (p.length && yes(said))) {
        const n = totals(c.setup), content = { ...c, setup: { ...c.setup, totalQ: c.setup.totalQ && str(n.q), totalMarks: c.setup.totalMarks && str(n.marks ?? 0), totalTime: c.setup.totalTime && str(n.time) } };
        return go('check', ['Totals follow the table'], '', content);
      }
      const r = setup(); if (r) return r;
      if (yes(said)) return go(afterCheck(t), ['Setup confirmed'], 'Great.');
      return no(said) ? huh('Okay, what should I change?') : huh();
    }
    case 'topics': return (new RegExp(`\\b${T}\\b`).test(s) ? setup() : null) ?? place() ?? huh();
    case 'levels': {
      const l = readLevels(said), got = Object.entries(l).map(([k, v]) => `${k === 'all' ? 'All' : TYPE_SHORT[k as QType]}: ${v}`);
      if (got.length) return go('frameworks', got, 'Got it.', eachMap(c, (e, q) => ({ ...e, cat: [l[q.type] ?? l.all ?? e.cat[0] ?? LEVEL_OF[q.type]] })));
      return yes(said) || /\bthats? fine\b/.test(s) ? go('frameworks', ['Levels kept'], 'Good.') : setup() ?? place() ?? huh();
    }
    case 'frameworks': {
      if (/\b(skip|none|optional|leave|not needed)\b/.test(s) || no(said)) return go('review', ['No framework'], 'Okay, skipped.', eachMap(c, e => ({ ...e, fw: [] })));
      const m = s.replace(/\be p a\b/g, 'epa').match(/\bepa (\d)\b/), f = m && FW.find(x => x.id === (m[1] === '1' ? 'KF1.1' : `E${m[1]}`));
      return f ? go('review', [`All: ${fwChip(f.id)}`], 'Linked.', eachMap(c, e => ({ ...e, fw: [f.id] }))) : setup() ?? huh('I can link EPA 1 to EPA 7 by voice. For others, use the Map page.');
    }
    case 'review': case 'confirm': {
      const a = analyse(t.course, c), u = uncovered(t), open = !a.ready || u.length > 0;
      if (t.stage === 'confirm') { if (no(said)) return go('review', [], 'Okay, not published.'); if (/\bpublish\b/.test(s) || yes(said)) return { ...stay('Published.', 'publish'), got: ['Published'] }; }
      if (open && (/\bfix\b/.test(s) || yes(said))) {
        const r = a.ready ? { content: c } : shareTopics(t.course, c, {}); if ('trouble' in r) return huh(r.trouble);
        const content = coverClos(t.course, r.content), still = uncovered({ ...t, content });
        return still.length ? huh(`The exam has too few questions to cover ${list(still)}. Add some first, like “add 5 more MCQs”.`) : go('review', ['All CLOs covered'], 'Fixed.', content);
      }
      if (/\bpublish\b/.test(s) && !no(said)) return open ? huh('It can’t be published yet.') : go('confirm', []);
      if (new RegExp(`\\b${T}\\b`).test(s)) { const l = readLevels(said); if (Object.keys(l).length) return go('review', Object.entries(l).map(([k, v]) => `${k === 'all' ? 'All' : TYPE_SHORT[k as QType]}: ${v}`), 'Changed.', eachMap(c, (e, q) => ({ ...e, cat: [l[q.type] ?? l.all ?? e.cat[0]] }))); const r = setup(); if (r) return r; }
      if (topicsIn(s, topicsOf(t.course, c)).length) { const r = place(); if (r) return r; }
      if (/\b(change|edit|something)\b/.test(s)) return stay('Sure. Tell me the change, like “make it 15 MCQs”, “6 on trees, rest evenly” or “MCQs remember”.');
      if (no(said)) return huh('Okay, what should I change?');
      return yes(said) ? go('confirm', []) : setup() ?? huh();
    }
  }
}
