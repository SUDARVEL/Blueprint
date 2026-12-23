import { useState } from 'react';
import { Search } from 'lucide-react';
import type { QType } from '../lib/types';
import { courseOf, LEVELS } from '../lib/course';
import { BANK, paperName, usedText, type BankItem } from '../lib/bank';
import { TYPE_SHORT } from '../lib/model';
import { Btn, Chip, Close, Dialog, Empty, Link, Select } from '../ui/kit';
import { Nav2 } from '../ui/chrome';

export function BankPreview({ b, onClose, action }: { b: BankItem; onClose: () => void; action?: React.ReactNode }) {
  return <Dialog label="Preview question" width={600} onClose={onClose}><div className="dh row between"><h2 className="t18">Preview</h2><Close onClick={onClose} /></div><div className="db col g12"><div className="row g6 wrap"><Chip>{TYPE_SHORT[b.type]}</Chip><Chip tone="blue">{b.clos.join(', ')}</Chip><Chip>{b.topic}</Chip><Chip>{b.level}</Chip><Chip>{b.difficulty}</Chip></div><p className="t16 ink">{b.text}</p>{b.options.map((o, i) => <div key={i} className={`optrow ${i === b.correct ? 'ok' : ''}`}><span className="dot" />{o}</div>)}<div><b className="t12 subtle">Answer key</b><div>{b.answer}</div></div><div className="t12 subtle">{b.used.length ? `In ${b.used.map(u => `${paperName(u)} (${u.q})`).join(', ')}` : 'Never used in a paper'} · Written by {b.author}</div></div><div className="df row g10" style={{ justifyContent: 'flex-end' }}><Btn onClick={onClose}>Close</Btn>{action}</div></Dialog>;
}
export default function Bank() {
  const [find, setFind] = useState(''), [type, setType] = useState(''), [topic, setTopic] = useState(''), [level, setLevel] = useState(''), [used, setUsed] = useState(''), [n, setN] = useState(20), [see, setSee] = useState<BankItem | null>(null);
  const rows = BANK.filter(b => (!type || b.type === type) && (!topic || b.topic === topic) && (!level || b.level === level) && (!used || (used === 'Never used') === !b.used.length) && b.text.toLowerCase().includes(find.trim().toLowerCase()));
  const clear = () => { setFind(''); setType(''); setTopic(''); setLevel(''); setUsed(''); };
  return <><Nav2 on="bank" /><main className="page col g16"><div><h1 style={{ fontSize: 22, fontWeight: 700 }}>Question bank</h1><div className="t13 muted">CS101 – Data Structures · {BANK.length} questions, {BANK.filter(b => b.state === 'Approved').length} approved. Authors can pick approved ones only.</div></div>
    <div className="row g8 wrap"><label className="unit" style={{ width: 280 }}><Search size={16} color="#6b7280" /><input aria-label="Search questions" placeholder="Search questions" value={find} onChange={e => setFind(e.target.value)} /></label><Select label="Type" placeholder="All types" value={type} options={(['MCQ', 'TF', 'SAQ', 'CSAQ'] as QType[]).map(t => [t, TYPE_SHORT[t]])} onChange={setType} /><Select label="Topic" placeholder="All topics" value={topic} options={courseOf('cs101').topics} onChange={setTopic} /><Select label="Level" placeholder="All levels" value={level} options={LEVELS} onChange={setLevel} /><Select label="Use" placeholder="Used and new" value={used} options={['Never used', 'Used before']} onChange={setUsed} /><span className="t13 subtle right">{rows.length} found</span></div>
    <div className="scroll"><table className="table"><thead><tr>{['Question', 'Type', 'CLO', 'Topic', 'Level', 'Use', 'State', ''].map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{rows.slice(0, n).map(b => <tr key={b.id}><td className="ink" style={{ minWidth: 320 }}>{b.text}</td><td className="nowrap">{TYPE_SHORT[b.type]}</td><td className="nowrap">{b.clos.join(', ')}</td><td>{b.topic}</td><td>{b.level}</td><td className="nowrap">{usedText(b)}</td><td><Chip tone={b.state === 'Draft' ? 'amber' : 'green'}>{b.state}</Chip></td><td><Link className="t13" onClick={() => setSee(b)}>Preview</Link></td></tr>)}{!rows.length && <tr><td colSpan={8}><Empty title="No question matches"><Link onClick={clear}>Clear search and filters</Link></Empty></td></tr>}</tbody></table></div>
    {rows.length > n && <Btn style={{ alignSelf: 'center' }} onClick={() => setN(n + 20)}>Show 20 more</Btn>}</main>{see && <BankPreview b={see} onClose={() => setSee(null)} />}</>;
}
