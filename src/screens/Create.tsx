import { useState } from 'react';
import { courseOf, courseTitle, EXAMS } from '../lib/course';
import { totals } from '../lib/model';
import { createBlueprint, taken, useStore } from '../lib/store';
import type { Blueprint } from '../lib/types';
import { Btn, Chip, Close, Dialog, Link, Select } from '../ui/kit';
import { nav } from '../ui/router';

const line = (b: Blueprint) => { const t = totals(b.content.setup), clos = new Set(Object.values(b.content.map).flatMap(m => m.clos)).size; return `${b.status[0].toUpperCase()}${b.status.slice(1)} · ${t.q} questions · ${t.marks ?? '–'} marks · ${t.time} min${clos ? ` · ${clos} CLOs` : ''}`; };
export default function Create({ exam: first = '', onClose }: { exam?: string; onClose: () => void }) {
  const s = useStore(x => x), f = s.filters, c = courseOf(f.course);
  const [step, setStep] = useState(1), [exam, setExam] = useState(first), [how, setHow] = useState<'new' | 'copy'>('new'), [from, setFrom] = useState('');
  const used = exam ? taken(s, exam) : undefined;
  const old = s.blueprints.filter(b => b.course === f.course && b.content.setup.rows.length).sort((a, b) => +(b.exam === exam) - +(a.exam === exam) || b.year.localeCompare(a.year));
  const next = () => { setStep(2); const same = old.find(b => b.exam === exam); setHow(same ? 'copy' : 'new'); setFrom((same ?? old[0])?.id ?? ''); };
  const open = (b: Blueprint) => { onClose(); nav(b.status === 'draft' ? ['', 'setup', 'map', 'review'][b.step] : 'view', b.id); };
  const go = () => { const id = createBlueprint(exam, how === 'copy' ? old.find(b => b.id === from) : undefined); onClose(); nav('setup', id); };
  const info = (k: string, v: string) => <div key={k} className="col g2"><span className="t12 subtle">{k}</span><b className="ink">{v}</b></div>;
  return <Dialog label="Create Blueprint" onClose={onClose}>
    <div className="dh row between"><div><h2 style={{ fontSize: 20 }}>Create Blueprint</h2><div className="t13 subtle">{step === 1 ? 'Step 1 of 2 · Pick the exam' : 'Step 2 of 2 · Choose how to start'}</div></div><Close onClick={onClose} /></div>
    {step === 1 ? <div className="db col g8"><b className="t13 muted">This blueprint is for</b><div className="row g24 wrap" style={{ background: 'var(--bg)', borderRadius: 8, padding: '10px 16px' }}>{info('Program', c.program)}{info('Course', courseTitle(c.id))}{info('Academic year', f.year)}</div><div className="t12 subtle">Picked on your Home page. To change it, go back to Home.</div>
      <b className="t13 muted" style={{ marginTop: 12 }}>Which exam is this blueprint for?</b><Select label="Exam" value={exam} placeholder="Select an exam" onChange={setExam} options={Object.entries(EXAMS).map(([e, t]) => [e, `${e}  ·  ${t}${taken(s, e) ? '  (already has a blueprint)' : ''}`])} />
      {used ? <div className="note amber row between g10"><span>{exam} already has a {used.status} blueprint for {f.year}. {used.status === 'draft' ? 'Finish that one' : 'Edit that one'} instead.</span><Link className="t13 nowrap" onClick={() => open(used)}>Open it</Link></div> : exam && <div className="note row g10 wrap" style={{ color: 'var(--muted)' }}>This blueprint will be saved as <b className="blue t13">{c.code} · {exam} · {f.year}</b></div>}</div>
      : <div className="db col g20"><div className="col g12" style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 8, padding: 16 }}><div className="row between"><b className="t13 subtle">This blueprint is for</b><Link onClick={() => setStep(1)}>Change</Link></div><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: '10px 14px' }}>{info('Program', c.program)}{info('Course', courseTitle(c.id))}{info('Academic year', f.year)}{info('Exam', exam)}{info('Exam type', EXAMS[exam])}</div></div>
        <b className="t15 ink">How do you want to start?</b>
        <button type="button" role="radio" aria-checked={how === 'new'} className={`opt ${how === 'new' ? 'on' : ''}`} onClick={() => setHow('new')}><span className="radio" /><span><b className="t15 ink">New blueprint</b><span className="t13 subtle" style={{ display: 'block', marginTop: 4 }}>Start empty. In Step 1 you set how many questions of each type, and their marks and time.</span></span></button>
        <div className={`opt ${how === 'copy' ? 'on' : ''}`}><span className="radio" /><div className="col g8 grow"><button type="button" role="radio" aria-checked={how === 'copy'} disabled={!old.length} onClick={() => setHow('copy')}><span className="row g8"><b className="t15 ink">Use an existing blueprint</b><Chip tone="green">Faster</Chip></span><span className="t13 subtle" style={{ display: 'block', marginTop: 4 }}>{old.length ? `Copy a blueprint made before for ${c.code}, then change what is different this year.` : `There is no earlier blueprint for ${c.code} to copy.`}</span></button>
          {how === 'copy' && <><b className="t12 subtle">Pick the blueprint to copy</b><div className="col g8" style={{ maxHeight: 220, overflow: 'auto' }}>{old.map(b => <button type="button" role="radio" aria-checked={from === b.id} key={b.id} className={`opt ${from === b.id ? 'on' : ''}`} style={{ padding: 12, borderWidth: 1, background: '#fff', alignItems: 'center' }} onClick={() => setFrom(b.id)}><span className="radio" /><span><span className="row g8"><b className="ink">{b.exam} · {b.year}</b>{b.exam === exam && b.id === old[0].id && <Chip tone="blue">Same exam, last year</Chip>}</span><span className="t12 subtle">{line(b)}</span></span></button>)}</div><div className="t12 subtle" style={{ background: '#fff', borderRadius: 6, padding: 10 }}>We copy the setup (questions per type, marks and time) and the CLO mapping. Questions are never copied. You check everything in Step 1 before anything is saved, and last year&apos;s blueprint stays as it was.</div></>}</div></div></div>}
    <div className="df row g12">{step === 2 && <Btn onClick={() => setStep(1)}>Back</Btn>}<span className="grow" /><Btn onClick={onClose}>Cancel</Btn>{step === 1 ? <Btn pri disabled={!exam || !!used} onClick={next}>Next</Btn> : <Btn pri disabled={how === 'copy' && !from} onClick={go}>Continue</Btn>}</div>
  </Dialog>;
}
