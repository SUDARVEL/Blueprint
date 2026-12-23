import type { Content } from '../lib/types';
import { courseOf } from '../lib/course';
import { int, marksOf, num, planRows, plural, questionsOf, round, rowCount, rowType, totals, TYPE_NAME } from '../lib/model';
import { Bar, Tip } from '../ui/kit';

export function CloTip({ id, course }: { id: string; course: string }) { return <span className="nowrap">{id}<Tip title={id}>{courseOf(course).clos.find(c => c.id === id)?.text}</Tip></span>; }
export function SetupTable({ c }: { c: Content }) {
  const s = c.setup, t = totals(s), same = (x: (number | null)[]) => new Set(x).size === 1 ? String(x[0] ?? '–') : 'Varies';
  return <div className="scroll"><table className="table"><thead><tr>{['Question type', 'Questions', 'Marks each', 'Total marks', 'Time'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{s.rows.map(r => { const subs = r.groups.flat(), sizes = r.groups.map(g => g.length), cs = r.type === 'CSAQ', n = int(r.n) ?? 0;
    return <tr key={r.id}><td>{cs ? `CSAQ · ${plural(r.groups.length, 'question')} × ${new Set(sizes).size === 1 ? sizes[0] : sizes.join(' + ')} sub-questions` : TYPE_NAME[r.type]}</td><td>{rowCount(r)}{cs && ' sub-q'}</td><td>{cs ? same(subs.map(x => marksOf(s, x.marks))) : marksOf(s, r.marks) ?? '–'}</td><td>{round(cs ? subs.reduce((a, x) => a + (marksOf(s, x.marks) ?? 0), 0) : (marksOf(s, r.marks) ?? 0) * n)}</td><td>{round(cs ? subs.reduce((a, x) => a + (num(x.time) ?? 0), 0) : (num(r.time) ?? 0) * n)} min</td></tr>; })}</tbody><tfoot><tr><td>Total</td><td>{t.q}</td><td /><td>{t.marks ?? '–'}</td><td>{t.time} min</td></tr></tfoot></table></div>;
}
export function MapTable({ c, course }: { c: Content; course: string }) {
  const rows = planRows(c), fw = (l: string[]) => [l.some(x => /^(KF|E|S2E)/.test(x)) && 'EPA', l.some(x => /^(CIS|BPS|CEA|DPS)/.test(x)) && 'EmiratesMED'].filter(Boolean).join(', ') || '–';
  return <div className="scroll"><table className="table"><thead><tr>{['CLO', 'Topic', 'Frameworks', 'Level', 'Type', '% marks', 'Questions'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r.id}><td>{r.clos.length ? r.clos.map(x => <CloTip key={x} id={x} course={course} />).reduce<React.ReactNode[]>((a, x, i) => i ? [...a, ', ', x] : [x], []) : '–'}</td><td>{r.topic || '–'}</td><td>{fw(r.fw)}</td><td>{r.levels.join(', ') || '–'}</td><td>{rowType(r)}</td><td>{Math.round(r.pct)}%</td><td>{r.qs.length}</td></tr>)}{!rows.length && <tr><td colSpan={7} className="subtle">Nothing is mapped yet.</td></tr>}</tbody><tfoot><tr><td>Total</td><td /><td /><td /><td /><td>{Math.round(rows.reduce((a, r) => a + r.pct, 0))}%</td><td>{rows.reduce((a, r) => a + r.qs.length, 0)} of {questionsOf(c.setup).length}</td></tr></tfoot></table></div>;
}
export const ShareRow = ({ id, course, pct, max }: { id: string; course: string; pct: number; max: number }) => <div className="col g4"><div className="row between t13"><CloTip id={id} course={course} /><b>{pct}%</b></div><Bar pct={max ? pct / max * 100 : 0} /></div>;
