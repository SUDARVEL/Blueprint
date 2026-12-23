import { Check, Copy, Lock, Pencil } from 'lucide-react';
import type { Blueprint } from '../lib/types';
import { Btn, Close, Dialog } from '../ui/kit';

export default function EditAsk({ bp, onClose, onEdit }: { bp: Blueprint; onClose: () => void; onEdit: () => void }) {
  const n = bp.usedCount, many = `${n} assessment${n === 1 ? '' : 's'}`;
  const line = (icon: React.ReactNode, t: string, d: string) => <div className="row g14 top"><span className="tile" style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg2)' }}>{icon}</span><div><b className="t15 ink">{t}</b><div className="muted">{d}</div></div></div>;
  return <Dialog label="Edit this blueprint?" width={700} onClose={onClose}><div className="col g20" style={{ padding: '26px 32px' }}>
    <div className="row g12 top"><span className="tile" style={{ width: 38, height: 38, background: 'var(--indigo-soft)', color: 'var(--indigo)' }}><Pencil size={17} /></span><div className="grow"><h2 style={{ fontSize: 20 }}>Edit this blueprint?</h2><div className="muted">It&apos;s published{n ? ` and used in ${many}` : ' and not used yet'}. Here&apos;s what happens if you edit it.</div></div><Close onClick={onClose} /></div>
    {line(<Copy size={15} />, 'You edit this same blueprint', 'Your changes stay unsaved until you click Save changes. You can discard them any time.')}
    {line(<Lock size={15} />, "Assessments already made don't change", n ? `The ${many} made from it keep their items and mapping.` : 'There are none yet.')}
    {line(<Check size={15} />, 'New assessments get your changes', 'After you save, anyone creating a new assessment for this exam gets the updated plan.')}
    {n > 0 && <div className="note amber" style={{ border: '1px solid var(--amber-line)' }}><b className="t13">Used in {many}</b><div className="ink" style={{ marginTop: 4 }}>{bp.usages.map(u => `${u.name} – ${u.by} (${u.status}${u.date ? `, ${u.date}` : ''})`).join(' · ')}{n > bp.usages.length && ` · and ${n - bp.usages.length} more`}</div></div>}
    <div className="row g10" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}><span className="t13 subtle grow">Nothing is changed yet.</span><Btn onClick={onClose}>Cancel</Btn><Btn pri onClick={onEdit}><Pencil size={14} />Edit blueprint</Btn></div></div></Dialog>;
}
