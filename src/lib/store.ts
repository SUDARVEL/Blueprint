import { useSyncExternalStore } from 'react';
import type { Blueprint, Content, Notice, Paper } from './types';
import { copyContent, diffContent, emptyContent, realChanges, uid } from './model';
import { seedBlueprints, seedNotices, seedPapers } from './seed';

export interface Filters { program: string; year: string; semester: string; course: string }
export interface State {
  v: 1; blueprints: Blueprint[]; papers: Paper[]; notices: Notice[]; filters: Filters;
  /** Exams someone asked a blueprint for. They show as “Not started” on Home. */
  asked: { exam: string; course: string; year: string }[];
  banner: string | null;
}
const KEY = 'digiassess-blueprint-v1';
const filters: Filters = { program: 'B.Sc CS', year: '2026–27', semester: 'Semester 3', course: 'cs101' };
export const sampleState = (): State => ({ v: 1, blueprints: seedBlueprints(), papers: seedPapers(), notices: seedNotices(), filters, asked: [{ exam: 'End Semester Exam', course: 'cs101', year: '2026–27' }], banner: null });
/** First visit: nothing made this year. Older blueprints stay so “Use an existing blueprint” still works. */
export const firstVisitState = (): State => ({ ...sampleState(), blueprints: seedBlueprints().filter(b => b.year !== '2026–27').map(b => ({ ...b, carriedInto: undefined })), notices: [], asked: [] });

// Rendered on the server first, so the saved state is only read in the browser.
const server = sampleState();
let state: State = server, loaded = false;
const subs = new Set<() => void>();
function load() {
  loaded = true;
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.v === 1) state = s; } catch { /* storage blocked: keep the sample data for this visit */ }
}
export const getState = () => { if (!loaded && typeof window !== 'undefined') load(); return state; };
export function setState(f: (s: State) => State) {
  state = f(getState());
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach(x => x());
}
export const useStore = <T,>(pick: (s: State) => T): T => pick(useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, getState, () => server));

const now = () => new Date().toISOString();
export const updateBp = (id: string, f: (b: Blueprint) => Blueprint, touch = true) =>
  setState(s => ({ ...s, blueprints: s.blueprints.map(b => b.id === id ? { ...f(b), ...(touch ? { updated: now() } : {}) } : b) }));
export const updatePaper = (id: string, f: (p: Paper) => Paper) => setState(s => ({ ...s, papers: s.papers.map(p => p.id === id ? { ...f(p), updated: now() } : p) }));
const notice = (text: string): Notice => ({ id: uid('n'), text, when: 'Just now', kind: 'info', read: false });
export const notify = (text: string) => setState(s => ({ ...s, notices: [notice(text), ...s.notices] }));

export const work = (b: Blueprint) => b.editing ?? b.content;
export const saveWork = (id: string, c: Content, step?: 1 | 2 | 3) => updateBp(id, b => b.editing ? { ...b, editing: c } : { ...b, content: c, step: step ?? b.step });

export function createBlueprint(exam: string, from?: Blueprint): string {
  const id = uid('bp');
  setState(s => {
    const f = s.filters;
    const b: Blueprint = { id, course: f.course, year: f.year, semester: f.semester, exam, status: 'draft', step: 1, version: 0, content: from ? copyContent(from.content) : emptyContent(), usedCount: 0, usages: [], updated: now() };
    return { ...s, blueprints: [b, ...s.blueprints], banner: null };
  });
  return id;
}
export const publishBlueprint = (id: string) => setState(s => {
  const b = s.blueprints.find(x => x.id === id)!;
  return { ...s, asked: s.asked.filter(a => !(a.exam === b.exam && a.course === b.course && a.year === b.year)), notices: [notice(`${b.exam} blueprint is published. Faculty were told.`), ...s.notices],
    blueprints: s.blueprints.map(x => x.id === id ? { ...x, status: 'published', version: 1, step: 3, publishedOn: now(), updated: now() } : x) };
});
export const startEditing = (id: string) => updateBp(id, b => ({ ...b, editing: b.editing ?? structuredClone(b.content) }), false);
export const discardEditing = (id: string) => updateBp(id, b => ({ ...b, editing: undefined }), false);
export const changesOf = (b: Blueprint) => b.editing ? diffContent(b.content, b.editing) : [];
export const saveEditing = (id: string, tell: boolean) => setState(s => {
  const b = s.blueprints.find(x => x.id === id)!; if (!b.editing) return s;
  const lastChange = changesOf(b);
  return { ...s, banner: id, notices: tell && b.usedCount ? [notice(`Authors using ${b.exam} were told what changed`), ...s.notices] : s.notices,
    blueprints: s.blueprints.map(x => x.id === id ? { ...x, content: b.editing!, editing: undefined, version: x.version + 1, updated: now(), justUpdated: true, lastChange, told: tell, usages: x.usages.map(u => ({ ...u, note: tell && u.status === 'Draft' ? 'updated' : undefined })) } : { ...x, justUpdated: false }) };
});
export const hasChanges = (b: Blueprint) => realChanges(changesOf(b)).length > 0;
export const duplicateBlueprint = (id: string) => setState(s => {
  const b = s.blueprints.find(x => x.id === id)!;
  return { ...s, blueprints: [{ ...b, id: uid('bp'), year: s.filters.year, carriedInto: undefined, status: 'draft', before: undefined, step: 1, version: 0, content: copyContent(b.content), editing: undefined, usages: [], usedCount: 0, updated: now(), publishedOn: undefined, justUpdated: false, lastChange: undefined }, ...s.blueprints] };
});
export const archiveBlueprint = (id: string) => updateBp(id, b => ({ ...b, status: 'archived', before: b.status === 'archived' ? b.before : b.status, editing: undefined }));
export const restoreBlueprint = (id: string) => updateBp(id, b => ({ ...b, status: b.before ?? 'draft', before: undefined, carriedInto: undefined }));
export const deleteBlueprint = (id: string) => setState(s => ({ ...s, blueprints: s.blueprints.filter(b => b.id !== id) }));
export const inList = (b: Blueprint, f: Filters) => b.course === f.course && (b.year === f.year || b.carriedInto === f.year);
/** Only one live or draft blueprint per exam, course and year. */
export const taken = (s: State, exam: string) => s.blueprints.find(b => b.exam === exam && b.course === s.filters.course && b.year === s.filters.year && b.status !== 'archived');

/** Keep “Used in” in step with the author’s papers. */
export const syncUsage = (p: Paper, overrides: number) => setState(s => ({ ...s, blueprints: s.blueprints.map(b => {
  if (b.id !== p.blueprint) return b;
  const u = { id: p.id, name: p.name, by: 'You', status: p.status, date: p.schedule?.date, overrides }, has = b.usages.some(x => x.id === p.id);
  return { ...b, usedCount: b.usedCount + (has ? 0 : 1), usages: has ? b.usages.map(x => x.id === p.id ? { ...x, ...u } : x) : [...b.usages, u] };
}) }));

export function when(iso: string): string {
  const d = new Date(iso), t = new Date();
  if (d.toDateString() === t.toDateString()) return `Today, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  return day(iso);
}
export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace('Sept', 'Sep');
