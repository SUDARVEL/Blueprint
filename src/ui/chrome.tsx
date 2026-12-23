import { useState, type ReactNode } from 'react';
import { CircleHelp, Bell, CalendarDays, Check, ChevronDown, ChevronLeft, CircleCheck, MinClock, Hash, Link2, Pencil, Share2, Trophy } from './icons';
import type { Blueprint, Content } from '../lib/types';
import { courseOf, courseTitle, EXAMS } from '../lib/course';
import { bpTitle, num, totals } from '../lib/model';
import { firstVisitState, sampleState, setState, useStore } from '../lib/store';
import { Anchor, anchorOf, Btn, Chip, copy, Link, Pop, toast } from './kit';
import { force, href, nav } from './router';
import { resetTips, showTips } from './tour';

export function Account() {
  const [at, set] = useState<Anchor | null>(null);
  const go = (f: () => void) => () => { set(null); f(); };
  return <><button type="button" className="avatar" data-tour="account" aria-label="Your account" onClick={e => set(anchorOf(e.currentTarget))}>FA</button>
    {at && <Pop at={at} width={280} end className="menu" label="Account" onClose={() => set(null)}>
      <div className="hd"><b className="ink">Dr. Fatima</b><div className="t12 subtle">Course coordinator</div></div>
      <button type="button" onClick={go(() => nav('author'))}>Switch to Assessment Author</button>
      <button type="button" onClick={go(showTips)}>Show tips for this page</button>
      <button type="button" onClick={go(() => nav('usage'))}>Blueprint usage</button>
      <button type="button" onClick={go(() => { setState(sampleState); force('home'); toast('Sample data is back'); })}>Reset sample data</button>
      <button type="button" onClick={go(() => { setState(firstVisitState); resetTips(); force('home'); toast('Showing a first visit'); })}>Start as a first visit</button>
    </Pop>}</>;
}
export const NoticeIcon = ({ kind }: { kind: string }) => <span className="tile" style={{ width: 32, height: 32, borderRadius: 8, background: kind === 'year' ? '#f0fdf4' : '#eef2ff', color: kind === 'year' ? '#16a34a' : '#4338ca' }}>{kind === 'year' ? <CalendarDays size={16} /> : <Bell size={16} />}</span>;
export function BellButton() {
  const list = useStore(s => s.notices), [at, set] = useState<Anchor | null>(null), unread = list.some(n => !n.read);
  const close = () => { set(null); setState(s => ({ ...s, notices: s.notices.map(n => ({ ...n, read: true })) })); };
  return <><button type="button" className="bell" aria-label={unread ? 'Notifications, new' : 'Notifications'} onClick={e => set(anchorOf(e.currentTarget))}><Bell size={18} />{unread && <i />}</button>
    {at && <Pop at={at} width={340} end label="Notifications" onClose={close}><div className="hd t16 m ink">Notifications</div>
      {list.length ? list.map(n => <div key={n.id} className="row g12" style={{ padding: '10px 14px', borderTop: '1px solid var(--line)' }}><NoticeIcon kind={n.kind} /><div><div className="ink">{n.text}</div><div className="t12 subtle">{n.when}</div></div></div>) : <div className="t13 subtle" style={{ padding: 14 }}>No notifications yet</div>}</Pop>}</>;
}
export const Nav = ({ on }: { on: 'home' | 'blueprints' }) => <header className="nav"><a className="logo" href="#home"><i><Check size={15} strokeWidth={3} /></i>DigiAssess</a><a className={on === 'home' ? 'on' : ''} href="#home">Home</a><a className={on === 'blueprints' ? 'on' : ''} href="#blueprints">Blueprints</a><span className="right" /><BellButton /><Account /></header>;
export const Nav2 = ({ on = 'blueprints' }: { on?: string }) => <header className="nav2"><a className="brand" href="#home">DigiAssess</a>{[['home', 'Home'], ['author', 'Assessments'], ['bank', 'Question bank'], ['blueprints', 'Blueprints']].map(([k, t]) => <a key={k} className={on === k ? 'on' : ''} href={`#${k}`}>{t}</a>)}<button type="button" className="link row g6 right t13" onClick={showTips}><CircleHelp size={16} />Show tips</button></header>;

export function Share({ caret }: { caret?: boolean }) {
  const [at, set] = useState<Anchor | null>(null);
  return <><Btn onClick={e => set(anchorOf(e.currentTarget))}>{caret && <Share2 size={16} />}Share{caret && <ChevronDown size={14} />}</Btn>
    {at && <Pop at={at} width={300} end label="Share" onClose={() => set(null)}><div className="hd"><b className="ink">Share this blueprint</b><div className="t12 subtle">Anyone who can open DigiAssess can open the link. This prototype keeps data in one browser, so others see the sample data.</div></div><div className="ft"><Btn pri sm onClick={() => { void copy(location.href); set(null); }}><Link2 size={14} />Copy link</Btn></div></Pop>}</>;
}
const examLine = (b: Blueprint) => `${b.exam} · ${EXAMS[b.exam] ?? ''}`;

/** Header of Step 1, Step 3 and Published (3 steps). */
export function Head3({ bp, step, saved }: { bp: Blueprint; step: 1 | 2 | 3 | 4; saved?: ReactNode }) {
  const live = bp.status === 'published';
  return <><Nav2 /><div style={{ background: '#fff', padding: '20px 40px' }}><div className="row between g16"><div className="col g4"><div className="crumb"><a href="#blueprints">Blueprints</a> › {courseTitle(bp.course)}</div>
    <div className="row g10 wrap"><h1 style={{ fontSize: 22, fontWeight: 700 }}>{bpTitle(bp)}</h1><Chip tone={live ? 'green' : 'amber'}>{live ? 'Published' : 'Draft'}</Chip>{saved ?? <span className="t12 green row g4"><Check size={13} />Auto-saved</span>}</div>
    <div className="t13 muted">{courseTitle(bp.course)}  ·  {bp.year}  ·  {bp.semester}  ·  {examLine(bp)}</div></div><Share /></div>
    <div className="st3" style={{ marginTop: 14 }}>{['Questions', 'Map components', 'Check & publish'].flatMap((t, i) => { const c = i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''; return [i > 0 && <hr key={`h${t}`} className={i < step ? 'done' : ''} />, <span key={t} className={c} aria-current={c === 'cur' ? 'step' : undefined}><i>{c === 'done' ? <Check size={15} strokeWidth={3} /> : i + 1}</i><em>{t}</em></span>]; })}</div></div></>;
}

export const MetaStrip = ({ bp, children }: { bp: Blueprint; children: ReactNode }) => <div className="meta"><span><span>Course</span><b>{courseTitle(bp.course)}</b></span><span><span>Academic year</span><b>{bp.year}</b></span><span><span>Exam</span><b>{examLine(bp)}</b></span>{children}</div>;

/** Header of Step 2 and of editing a published blueprint (4 steps). */
export function Head4({ bp, content, step, status, summary, onDiscard }: { bp: Blueprint; content: Content; step: 1 | 2 | 3; status: ReactNode; summary?: string; onDiscard?: () => void }) {
  const t = totals(content.setup), s = content.setup, c = courseOf(bp.course), [kind, mode] = (EXAMS[bp.exam] ?? '').split(' · ');
  const box = (icon: ReactNode, name: string, have: number | null, want: number) => { const ok = have === want; return <div className="col center" style={{ background: ok ? 'var(--green-soft)' : 'var(--amber-soft)', borderRadius: 12, padding: '4px 16px', minWidth: 94 }}><div className="row g6 t12 muted" style={{ justifyContent: 'center' }}>{icon}{name}</div><div className="t15"><b className="t16" style={{ color: ok ? 'var(--green)' : 'var(--amber)' }}>{have ?? '–'}</b> / {want}</div></div>; };
  const wq = num(s.totalQ) ?? t.q, wm = num(s.totalMarks) ?? t.marks ?? 0, wt = num(s.totalTime) ?? t.time, ok = t.q === wq && t.marks === wm && t.time === wt;
  return <><div className="row g12" style={{ background: '#fff', padding: '7px 24px', borderBottom: '1px solid var(--line)' }}><button type="button" className="icon" aria-label="Back to blueprints" onClick={() => nav('blueprints')}><ChevronLeft size={20} /></button><div className="grow"><div className="crumb"><a href="#blueprints">Blueprints</a> &gt; <a className="ink" href="#blueprints">{c.code}</a></div><h1 style={{ fontSize: 20 }}>{bpTitle(bp)}</h1></div>{status}<Share caret /></div>
    <MetaStrip bp={bp}><Chip tone="amber">{bp.editing ? 'Editing – changes not saved yet' : 'Draft – not live yet'}</Chip></MetaStrip>
    {bp.editing && <div className="row g12" style={{ background: 'var(--indigo-soft)', padding: '10px 32px', borderBottom: '1px solid var(--line)' }}><Pencil size={15} color="#4338ca" /><div className="grow t13"><b style={{ color: 'var(--indigo)', fontSize: 14 }}>You&apos;re editing a published blueprint. Your changes are not saved yet.</b><div>Nothing changes for anyone until you click Save changes. {summary}</div></div><Link onClick={onDiscard}>Discard changes</Link></div>}
    <div className="st4">{['Assessment setup', 'Map components', 'Review', 'Settings & publish'].flatMap((x, i) => { const k = i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''; return [i > 0 && <hr key={`h${x}`} className={i < step ? 'done' : ''} />, <span key={x} className={k} aria-current={k === 'cur' ? 'step' : undefined}><i>{k === 'done' ? <Check size={16} strokeWidth={3} /> : i + 1}</i>{x}</span>]; })}</div>
    <div className="row between g16 wrap" style={{ background: '#fff', padding: '7px 48px', borderBottom: '1px solid var(--line)' }}><div className="col g4" style={{ flex: 1 }}><div>{c.code} - {c.name}</div><div className="row g4 wrap">{[bp.year, kind, mode, 'Regular'].map(x => <span key={x} className="chip" style={{ borderRadius: 8, border: '1px solid var(--line)', fontWeight: 400 }}>{x}</span>)}</div></div>
      <div className="row g8">{box(<Hash size={14} />, 'QUES', t.q, wq)}{box(<Trophy size={14} />, 'MARKS', t.marks, wm)}{box(<MinClock size={14} />, 'MIN', t.time, wt)}</div><div style={{ flex: 1, textAlign: 'right' }}><Chip tone={ok ? 'green' : 'amber'}><CircleCheck size={14} />{ok ? 'Adds up' : 'Does not add up'}</Chip></div></div></>;
}
export const NotFound = () => <><Nav on="blueprints" /><div className="page"><div className="card" style={{ padding: 40 }}><div className="col g12 center" style={{ alignItems: 'center' }}><h2>We can&apos;t find this page</h2><p className="subtle">It may have been deleted, or it was made in another browser.</p><a className="btn pri" style={{ textDecoration: 'none' }} href={href('blueprints')}>Back to Blueprints</a></div></div></div></>;
