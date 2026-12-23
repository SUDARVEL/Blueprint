import { Mic, ArrowRight, Book, CalendarDays, CircleCheck, Clock, FileText, PenLine, Plus, Users } from '../ui/icons';
import { useState, type ReactNode } from 'react';
import { COURSES, courseOf, YEARS } from '../lib/course';
import { setState, taken, useStore } from '../lib/store';
import { Bar, Btn, Chip, Link } from '../ui/kit';
import { NoticeIcon, Nav } from '../ui/chrome';
import { nav } from '../ui/router';
import Create from './Create';

export const STEP_NAME = ['', 'Questions', 'Map components', 'Check & publish'];
export function Stat({ icon, bg, fg, label, value, note, onClick }: { icon: ReactNode; bg: string; fg: string; label: string; value: number; note: string; onClick?: () => void }) {
  const body = <><span className="tile" style={{ background: bg, color: fg }}>{icon}</span><span className="col g2"><span className="t13 subtle">{label}</span><b>{value}</b><span className="t12 subtle">{note}</span></span></>;
  return onClick ? <button type="button" className="card stat" onClick={onClick}>{body}</button> : <div className="card stat">{body}</div>;
}
export default function Home() {
  const s = useStore(x => x), [make, setMake] = useState<string | null>(null);
  const f = s.filters, mine = s.blueprints.filter(b => b.course === f.course && b.year === f.year);
  const live = mine.filter(b => b.status === 'published'), drafts = mine.filter(b => b.status === 'draft');
  const asked = s.asked.filter(a => a.course === f.course && a.year === f.year && !taken(s, a.exam));
  const c = courseOf(f.course), open = asked.length + drafts.length, all = live.length + drafts.length + asked.length, h = new Date().getHours();
  const say = [live.length && `${live.length} live`, drafts.length && `${drafts.length} draft`, asked.length && `${asked.length} not started`].filter(Boolean) as string[];
  const todo = (icon: ReactNode, bg: string, fg: string, title: string, sub: string, act: ReactNode, hot?: boolean) => <div key={title} className="row g16" style={{ padding: '16px 24px', background: hot ? 'var(--primary-softer)' : undefined }}><span className="tile" style={{ width: 40, height: 40, background: bg, color: fg }}>{icon}</span><div className="grow"><div className="row g8 t15 m ink">{title}{hot && <Chip tone="solid">New</Chip>}</div><div className="t13 subtle" style={{ marginTop: 3 }}>{sub}</div></div>{act}</div>;
  return <><Nav on="home" /><main className="page col g24">
    <div className="row between wrap g16"><div><div className="t12 m subtle">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div><h1 className="t24" style={{ margin: '3px 0' }}>Good {h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, Dr. Fatima</h1><div className="subtle">Here&apos;s what&apos;s waiting for you.</div></div>
      <div className="row g16 wrap"><label className="btn" style={{ position: 'relative' }}><CalendarDays size={16} /><span className="subtle" style={{ fontWeight: 400 }}>Academic year</span>{f.year}<select aria-label="Academic year" value={f.year} onChange={e => setState(x => ({ ...x, filters: { ...x.filters, year: e.target.value } }))} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%' }}>{YEARS.map(y => <option key={y}>{y}</option>)}</select></label><Btn data-tour="voice" className="voice" onClick={() => nav('assist')}><Mic size={16} />Set up by voice</Btn><Btn pri data-tour="create" onClick={() => setMake('')}><Plus size={16} />Create Blueprint</Btn></div></div>
    <div className="stats">
      <Stat icon={<CircleCheck size={20} />} bg="#dcfce7" fg="#16a34a" label="Blueprints published" value={live.length} note={live.length ? 'Offered in Assessment creation' : 'None yet'} />
      <Stat icon={<PenLine size={20} />} bg="#fef3c7" fg="#b45309" label="Drafts" value={drafts.length} note={drafts[0] ? `${drafts[0].exam} · Step ${drafts[0].step} of 3` : 'Nothing started'} />
      <Stat icon={<Clock size={20} />} bg="#eef2ff" fg="#4338ca" label="Not started" value={asked.length} note={asked[0]?.exam ?? 'Nothing waiting'} />
      <Stat icon={<Users size={20} />} bg="#e0f2fe" fg="#0369a1" label={`Faculty on ${c.code}`} value={c.faculty} note="Told when a blueprint is published" />
    </div>
    <div className="side"><div className="col g24">
      <section className="card" data-tour="todo"><div className="row between" style={{ padding: '18px 24px', borderBottom: '1px solid var(--line)' }}><div><h2 className="t16">Your to-do</h2><div className="t12 subtle">Newest first. Each one has one button.</div></div><Chip tone="blue">{open} open</Chip></div>
        {asked.map(a => todo(<FileText size={18} />, '#eef2ff', '#4338ca', `Make the ${a.exam} blueprint`, `${c.code} · ${a.year} · Not started · Not offered in Assessment creation until it's published`, <Btn pri onClick={() => setMake(a.exam)}>Start</Btn>, true))}
        {drafts.map(b => todo(<PenLine size={18} />, '#fef3c7', '#b45309', `${b.exam} blueprint is a draft`, `${c.code} · ${b.year} · You stopped at Step ${b.step} · ${STEP_NAME[b.step]}`, <Btn onClick={() => nav(['', 'setup', 'map', 'review'][b.step], b.id)}>Continue</Btn>))}
        {!open && <div className="col g8 center" style={{ alignItems: 'center', padding: 32 }}><FileText size={34} color="#9ca3af" strokeWidth={1.3} /><b className="t15 ink">{live.length ? 'All done' : 'Nothing to do yet'}</b><p className="t13 subtle" style={{ maxWidth: 500 }}>Blueprints you need to make or finish will show up here. A blueprint is the plan for an exam paper – its question types, marks, time and what each CLO tests.</p><Btn pri onClick={() => setMake('')}>Create Blueprint</Btn></div>}
      </section>
      <section className="card" data-tour="courses" style={{ overflow: 'hidden' }}><div style={{ padding: '18px 24px' }}><h2 className="t16">Your courses</h2><div className="t12 subtle">Open a course to see its blueprints.</div></div>
        <div className="scroll"><div style={{ minWidth: 720 }}><div className="caps" style={{ display: 'grid', gridTemplateColumns: '266px 226px 1fr auto', padding: '10px 24px', background: 'var(--bg)', borderTop: '1px solid var(--line)' }}><span>Course</span><span>Blueprints</span><span>Faculty</span></div>
        {COURSES.map(k => { const on = k.id === f.course; return <div key={k.id} style={{ display: 'grid', gridTemplateColumns: '266px 226px 1fr auto', padding: '26px 24px', alignItems: 'center', borderTop: '1px solid var(--line)' }}><div className="row g12"><span className="tile" style={{ width: 36, height: 36, background: '#e0f2fe', color: '#0369a1' }}><Book size={17} /></span><div><div className="t15 m ink">{k.code} – {k.name}</div><div className="t12 subtle">{k.program} · {k.semester}</div></div></div>
          <div className="col g6" style={{ width: 200 }}>{on && say.length ? <><span className="t12 subtle nowrap">Blueprints: {say.join(' · ')}</span><Bar pct={all ? live.length / all * 100 : 0} color="#16a34a" /><span className="row g6">{live.length > 0 && <Chip tone="green">{live.length} live</Chip>}{drafts.length > 0 && <Chip tone="amber">{drafts.length} draft</Chip>}{asked.length > 0 && <Chip>{asked.length} not started</Chip>}</span></> : <><span className="t12 subtle">Blueprints: {s.blueprints.some(b => b.course === k.id && b.year === f.year) ? s.blueprints.filter(b => b.course === k.id && b.year === f.year).length : 'none yet'}</span><Bar pct={0} /></>}</div>
          <span className="row g6 muted"><Users size={16} />{k.faculty} faculty</span><Btn onClick={() => { setState(x => ({ ...x, filters: { ...x.filters, course: k.id, semester: k.semester } })); nav('blueprints'); }}><ArrowRight size={15} color="#0064c8" />Open course</Btn></div>; })}</div></div></section>
    </div>
      <Notices /></div>
  </main>{make !== null && <Create exam={make} onClose={() => setMake(null)} />}</>;
}
function Notices() {
  const list = useStore(x => x.notices), [all, setAll] = useState(false);
  return <section className="card"><div className="row between" style={{ padding: '17px 24px' }}><h2 className="t16">Notifications</h2><Link className="t13" onClick={() => setAll(!all)}>{all ? 'See fewer' : 'See all notifications'}</Link></div>
    {list.length ? list.slice(0, all ? 99 : 3).map(n => <div key={n.id} className="row g12" style={{ padding: '14px 20px', borderTop: '1px solid var(--line)' }}><NoticeIcon kind={n.kind} /><div><div className="ink">{n.text}</div><div className="t12 subtle">{n.when}</div></div></div>) : <div className="center" style={{ padding: 24, borderTop: '1px solid var(--line)' }}><b>No notifications yet</b><div className="t12 subtle">You&apos;ll be told here when someone asks for a blueprint.</div></div>}</section>;
}
