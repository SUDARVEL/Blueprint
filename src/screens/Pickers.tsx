import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Content, Level, QType, Question } from '../lib/types';
import { courseOf, FRAMEWORKS, FW_ORDER, fwChip, leaves, LEVELS, type FwNode } from '../lib/course';
import { emptyEntry, plural, rangeLabel, TYPE_SHORT } from '../lib/model';
import { Anchor, Btn, CheckBox, Link, Pop } from '../ui/kit';

interface Base { at: Anchor; onClose: () => void }
const Row = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => <button type="button" role="checkbox" aria-checked={on} className={`li ${on ? 'on' : ''}`} onClick={onClick}>{children}</button>;
const Tick = ({ on, some }: { on: boolean; some?: boolean }) => <span aria-hidden style={{ pointerEvents: 'none', display: 'inline-flex' }}><span className={`check sm ${on || some ? 'on' : ''}`}>{some && !on ? '–' : on ? '✓' : ''}</span></span>;
const names = (qs: Question[]) => qs.length === 1 ? qs[0].label : rangeLabel(qs);

/** Question numbers for a topic or a CLO. A question has one topic, so numbers used by another topic are grey. */
export function QuestionPicker({ at, qs, c, kind, id, onAdd, onClose }: Base & { qs: Question[]; c: Content; kind: 'topic' | 'clo'; id: string; onAdd: (keys: string[]) => void }) {
  const [pick, setPick] = useState<string[]>([]), e = (q: Question) => c.map[q.key] ?? emptyEntry();
  const here = (q: Question) => kind === 'topic' ? e(q).topic === id : e(q).clos.includes(id), other = (q: Question) => kind === 'topic' && !!e(q).topic && e(q).topic !== id;
  const picked = qs.filter(q => pick.includes(q.key));
  const head = (t: QType, x: Question[]) => { const m = [...new Set(x.map(q => q.marks))]; return t === 'CSAQ' ? 'CSAQ · sub-questions' : `${TYPE_SHORT[t]}${m.length === 1 ? ` · ${plural(m[0] ?? 0, 'mark')}` : ''} · ${rangeLabel(x)}`; };
  return <Pop at={at} end width={340} label={`Add questions to ${id}`} onClose={onClose}><div className="hd"><b className="ink">Add questions to {id}</b><div className="t12 subtle">Tick question numbers from step 1. Each becomes its own row.</div></div>
    <div className="col g10" style={{ padding: '0 14px 12px' }}>{(['MCQ', 'TF', 'SAQ', 'CSAQ'] as QType[]).map(t => { const x = qs.filter(q => q.type === t); return x.length > 0 && <div key={t}><div className="t11 m subtle" style={{ marginBottom: 5 }}>{t === 'TF' ? head(t, x).toUpperCase().replace(' · 1 MARK', ' · 1 mark') : head(t, x)}</div><div className="row g6 wrap">{x.map(q => { const used = here(q) || other(q), on = pick.includes(q.key); return <button type="button" key={q.key} aria-pressed={on || here(q)} disabled={used} title={here(q) ? 'Already here' : other(q) ? `Used by ${e(q).topic}` : undefined} className={`qp ${on ? 'on' : ''} ${used ? 'used' : ''}`} onClick={() => setPick(p => on ? p.filter(k => k !== q.key) : [...p, q.key])}>{on && '✓ '}{q.label}</button>; })}</div></div>; })}</div>
    <div className="ft col g8"><div className="t12 m blue">{pick.length ? `${pick.length} picked: ${rangeLabel(picked)}` : 'Nothing picked yet'}</div><div className="row between"><button type="button" className="t12 subtle" onClick={() => setPick([])}>Clear</button><Btn sm pri disabled={!pick.length} onClick={() => onAdd(pick)}>{pick.length ? `Add ${plural(pick.length)}` : 'Add questions'}</Btn></div></div></Pop>;
}

/** Shared state for “same value on every selected question”. */
const common = <T,>(qs: Question[], f: (q: Question) => T[]): T[] => qs.length ? f(qs[0]).filter(x => qs.every(q => f(q).includes(x))) : [];
interface Many extends Base { qs: Question[]; all: Question[]; c: Content }

export function CloPicker({ at, qs, all, c, course, not, onApply, onClose }: Many & { course: string; not?: string; onApply: (clos: string[]) => void }) {
  const get = (q: Question) => (c.map[q.key]?.clos ?? []).filter(x => x !== not), [sel, set] = useState(() => common(qs, get));
  const clos = courseOf(course).clos.filter(x => x.id !== not), one = qs.length === 1, m = c.map[qs[0].key], total = [...(not ? [not] : []), ...sel];
  const count = (id: string) => all.filter(q => c.map[q.key]?.clos.includes(id)).length, keys = new Set(qs.map(q => q.key));
  const after = (id: string) => all.filter(q => keys.has(q.key) ? sel.includes(id) : c.map[q.key]?.clos.includes(id)).length;
  const topics = [...new Set(qs.map(q => c.map[q.key]?.topic).filter(Boolean))];
  const msg = !sel.length ? one ? not ? 'Only in this CLO.' : 'No CLO picked yet.' : 'Pick at least one CLO.' : one ? total.length > 1 ? `${total.length} CLOs on ${qs[0].label} – it counts 1 in ${total.join(' and 1 in ')}. Its ${qs[0].marks ?? 0} marks stay on the question.` : `${sel[0]} on ${qs[0].label}.` : `${sel.join(' and ')} → all ${qs.length} questions. To give one question 2 CLOs, set it on that question's own row.`;
  return <Pop at={at} width={358} label="CLOs" onClose={onClose}><div className="hd"><b className="ink">{not ? `Also in CLO · ${names(qs)}` : one ? `CLOs for ${qs[0].label}` : `CLOs for ${qs.length} selected questions`}</b><div className="t12 subtle">Pick one or more. {one ? [m?.topic, TYPE_SHORT[qs[0].type], plural(qs[0].marks ?? 0, 'mark')].filter(Boolean).join(' · ') : [topics.length === 1 && topics[0], rangeLabel(qs)].filter(Boolean).join(' · ')}</div></div>
    {clos.map(x => { const on = sel.includes(x.id), a = count(x.id), b = after(x.id); return <Row key={x.id} on={on} onClick={() => set(s => on ? s.filter(y => y !== x.id) : [...s, x.id])}><Tick on={on} /><span className="grow"><b className="t13 ink">{x.id}</b><span className="t12 subtle" style={{ display: 'block' }}>{x.text}</span></span><span className={`t12 nowrap ${a !== b ? 'blue m' : 'subtle'}`}>{a !== b ? `${a} → ${b}` : a} question{b === 1 ? '' : 's'}</span></Row>; })}
    <div className="ft col g8"><div className="t12 m blue">{msg}</div><div className="row between"><button type="button" className="t12 subtle" onClick={() => set([])}>Clear</button><Btn sm pri disabled={!one && !sel.length} onClick={() => onApply(sel)}>{one ? 'Done' : `Apply to ${qs.length}`}</Btn></div></div></Pop>;
}
export function CategoryPicker({ at, qs, c, onApply, onClose }: Many & { onApply: (l: Level[]) => void }) {
  const [sel, set] = useState<Level[]>(() => common(qs, q => c.map[q.key]?.cat ?? [])), one = qs.length === 1, ord = LEVELS.filter(l => sel.includes(l));
  return <Pop at={at} width={230} label="Category" onClose={onClose}><div className="hd"><b className="ink">Category · {one ? qs[0].label : `${qs.length} selected`}</b><div className="t12 subtle">Pick one or more levels</div></div>{LEVELS.map(l => { const on = sel.includes(l); return <Row key={l} on={on} onClick={() => set(on ? sel.filter(x => x !== l) : [...sel, l])}><Tick on={on} /><b className="t13">{l}</b></Row>; })}
    <div className="ft col g8">{ord.length > 0 && <div className="t12 m blue">{one ? ord.length > 1 ? `${ord.length} levels on ${qs[0].label} – the row shows “${ord[0]} +${ord.length - 1}”.` : `${ord[0]} on ${qs[0].label}.` : `${ord.join(', ')} → all ${qs.length} questions.`}</div>}<div className="row between"><button type="button" className="t12 subtle" onClick={() => set([])}>Clear</button><Btn sm pri disabled={!one && !ord.length} onClick={() => onApply(ord)}>{one ? 'Done' : `Apply to ${qs.length}`}</Btn></div></div></Pop>;
}
export function TopicPicker({ at, qs, c, course, topics, onApply, onClose }: Many & { course: string; topics: string[]; onApply: (t: string) => void }) {
  const [sel, set] = useState(() => common(qs, q => [c.map[q.key]?.topic ?? ''])[0] ?? ''), one = qs.length === 1;
  return <Pop at={at} width={224} label="Topic" onClose={onClose}><div className="hd"><b className="ink">{one ? `Topic for ${qs[0].label}` : `Topic for ${qs.length} selected questions`}</b><div className="t12 subtle">From the {courseOf(course).code} course</div></div>{topics.map(t => <button type="button" key={t} role="radio" aria-checked={sel === t} className={`li ${sel === t ? 'on' : ''}`} onClick={() => set(t)}><span className="radio" style={{ width: 14, height: 14, borderWidth: sel === t ? 4 : 1 }} /><b className="t13">{t}</b></button>)}<div className="ft row" style={{ justifyContent: 'flex-end' }}><Btn sm pri disabled={!sel} onClick={() => onApply(sel)}>{one ? 'Done' : `Apply to ${qs.length}`}</Btn></div></Pop>;
}

export function FrameworkPicker({ at, title, start, onApply, onClose }: Base & { title: string; start: string[]; onApply: (fw: string[]) => void }) {
  const [sel, set] = useState(start), [find, setFind] = useState(''), [open, setOpen] = useState<Set<string>>(() => new Set(['EPA', 'S1', 'E1', 'ECF', 'C2']));
  const f = find.trim().toLowerCase(), hit = (n: FwNode): boolean => !f || n.label.toLowerCase().includes(f) || !!n.children?.some(hit);
  const flip = (ids: string[], on: boolean) => set(s => on ? [...new Set([...s, ...ids])] : s.filter(x => !ids.includes(x)));
  const node = (n: FwNode, depth: number, meta?: string): React.ReactNode => {
    if (!hit(n)) return null;
    const ids = leaves(n).map(l => l.id), k = ids.filter(x => sel.includes(x)).length, on = k === ids.length, some = k > 0 && !on, isOpen = !!f || open.has(n.id);
    return <div key={n.id}><div className="row g8" style={{ padding: `5px 14px 5px ${14 + depth * 16}px`, minHeight: 27, background: !n.children && on ? '#edf3ff' : n.children && depth && !isOpen ? 'var(--bg2)' : undefined }}><CheckBox sm on={on} some={some} label={n.label} onChange={() => flip(ids, !on)} /><button type="button" className={`grow ${depth ? 't12' : 't13 m'} ink`} onClick={() => n.children ? setOpen(s => { const x = new Set(s); if (!x.delete(n.id)) x.add(n.id); return x; }) : flip(ids, !on)}>{n.label}</button>{meta && <span className="t12 subtle nowrap">{meta}</span>}{n.children && (isOpen ? <ChevronUp size={14} color="#0064c8" /> : <ChevronDown size={14} />)}</div>
      {n.children && isOpen && <>{depth < 2 && <Link className="t12" style={{ marginLeft: 38 + depth * 16 }} onClick={() => flip(ids, !on)}>{on ? 'Clear All' : 'Select All'}</Link>}{n.children.map(x => node(x, depth + 1))}</>}</div>;
  };
  const list = FW_ORDER.filter(x => sel.includes(x)), any = FRAMEWORKS.some(x => hit({ ...x, label: x.name }));
  return <Pop at={at} width={466} label="Framework mapping" onClose={onClose}><div className="hd col g8"><div><b className="ink">{title}</b><div className="t12 subtle">Pick items from any framework – same lists as Framework Mapping in item authoring.</div></div><input className="field" style={{ height: 27, fontSize: 12 }} aria-label="Search frameworks" placeholder="Search" value={find} onChange={e => setFind(e.target.value)} /></div>
    {any ? FRAMEWORKS.map(x => node({ id: x.id, label: x.name, children: x.children }, 0, x.meta)) : <div className="t13 subtle" style={{ padding: 20 }}>Nothing matches “{find}”.</div>}
    <div className="ft row g8"><span className="t12 m blue grow">{list.length ? `${list.length} selected · ${list.slice(0, 3).map(fwChip).join(', ')}${list.length > 3 ? ` +${list.length - 3}` : ''}` : 'Nothing selected'}</span><Btn sm onClick={() => set([])}>Clear</Btn><Btn sm pri onClick={() => onApply(list)}>Apply</Btn></div></Pop>;
}
