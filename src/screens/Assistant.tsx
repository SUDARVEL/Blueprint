import { useEffect, useRef, useState } from 'react';
import { Check, CircleCheck, Keyboard, Mic, Send, Sparkle, Square, Undo2, Volume2, VolumeX, X } from '../ui/icons';
import type { Blueprint } from '../lib/types';
import { ask, nextStage, quick, respond, stageNo, type Ctx, type Talk } from '../lib/assistant';
import { courseOf, courseTitle } from '../lib/course';
import { analyse, copyContent, emptyContent, marksOf, plural, questionsOf, rowCount, spread, totals, TYPE_NAME } from '../lib/model';
import { createBlueprint, getState, publishBlueprint, saveWork, taken, useStore } from '../lib/store';
import { Bar, Btn, Chip, Link, toast } from '../ui/kit';
import { Nav2 } from '../ui/chrome';
import { nav, replace } from '../ui/router';
import { canListen, useVoice } from '../ui/voice';
import { checks } from './Review';

interface Msg { id: number; me?: boolean; text: string; got?: string[] }
const PAGE = ['setup', 'setup', 'map', 'review'];

// The address gets an id as soon as the exam is picked. That must not restart the conversation.
let made = '';
export const assistKey = (id: string) => !id || id === made ? 'new' : id;

export default function Assistant({ bp }: { bp?: Blueprint }) {
  const course = useStore(s => bp?.course ?? s.filters.course), year = useStore(s => bp?.year ?? s.filters.year), faculty = courseOf(course).faculty;
  const [talk, setTalk] = useState<Talk>(() => {
    const t: Talk = { stage: 'exam', course, exam: bp?.exam ?? '', content: bp?.content ?? emptyContent() }, stage = nextStage(t);
    return { ...t, stage: stage === 'check' && bp!.step > 1 ? analyse(course, t.content).ready ? 'review' : 'topics' : stage };
  });
  const [msgs, setMsgs] = useState<Msg[]>([]), [past, setPast] = useState<Talk[]>([]), [mode, setMode] = useState<'' | 'voice' | 'type'>(''), [busy, setBusy] = useState(false), [mute, setMute] = useState(false), [text, setText] = useState('');
  // Answers arrive from the microphone long after a render, so the newest values are read from here.
  const now = useRef({ talk, past, mode, mute, id: bp?.id ?? '', misses: 0, gone: false }), n = useRef(0), log = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null);
  now.current = { ...now.current, talk, past, mode, mute };
  const [able] = useState(canListen);

  const ctx = (exam = now.current.talk.exam): Ctx => {
    const s = getState(), old = s.blueprints.filter(b => b.course === course && b.exam === exam && b.id !== now.current.id && b.year !== year && b.content.setup.rows.length).sort((a, b) => b.year.localeCompare(a.year) || +(b.status === 'published') - +(a.status === 'published'))[0];
    return { faculty, earlier: old && { year: old.year, content: old.content }, blocked: e => { const b = taken(s, e); return b && b.status !== 'draft' ? `${e} already has a published blueprint for ${year}. Pick another exam.` : undefined; } };
  };
  const add = (m: Omit<Msg, 'id'>) => setMsgs(l => [...l, { ...m, id: ++n.current }]);
  const put = (t: Talk) => { now.current.talk = t; setTalk(t); if (now.current.id) saveWork(now.current.id, t.content, Math.max(1, stageNo(t.stage)) as 1 | 2 | 3); };
  const say = (line: string, got?: string[], after?: () => void) => {
    add({ text: line, got });
    if (now.current.mode === 'voice' && !now.current.mute) voice.speak(line, after ?? listen); else if (after) after(); else if (now.current.mode === 'voice') listen();
  };
  const hear = (said: string) => { if (!said.trim() || now.current.gone) return; add({ me: true, text: said.trim() }); setText(''); setBusy(true); setTimeout(() => { setBusy(false); if (!now.current.gone) answer(said); }, 450); };
  const voice = useVoice(hear);
  const listen = () => { if (!now.current.gone && now.current.mode === 'voice' && able) voice.listen(); };

  function answer(said: string) {
    const was = now.current.talk, c = ctx(), r = respond(was, said, c), go = (name: string) => { now.current.gone = true; voice.hush(); nav(name, name === 'blueprints' ? '' : now.current.id); };
    now.current.misses = r.ok ? 0 : now.current.misses + 1;
    const keep = () => setPast(p => [...p, was]);
    switch (r.effect) {
      case 'undo': { const l = now.current.past, last = l[l.length - 1]; if (!last) return say(`There is nothing to undo yet. ${ask(was, c)}`); setPast(l.slice(0, -1)); put(last); return say(`Okay, undone. ${ask(last, c)}`); }
      case 'create': {
        const exam = r.talk.exam, draft = taken(getState(), exam), id = draft?.id ?? createBlueprint(exam); now.current.id = made = id; replace('assist', id);
        const t: Talk = { ...r.talk, content: draft?.content ?? emptyContent(), stage: 'types' }, x = ctx(exam);
        t.stage = draft ? nextStage(t) : x.earlier ? 'start' : 'types'; if (draft && t.stage === 'check' && draft.step > 1) t.stage = analyse(course, t.content).ready ? 'review' : 'topics';
        put(t); return say(`${draft ? 'You already have a draft for this one, so let’s carry on with it.' : `Great, ${exam}.`} ${ask(t, x)}`, r.got);
      }
      case 'copy': { keep(); const t: Talk = { ...was, content: copyContent(c.earlier!.content), stage: 'check' }; put(t); return say(`Copied. ${ask(t, c)}`, r.got); }
      case 'publish': publishBlueprint(now.current.id); toast('Blueprint published'); return go('published');
      case 'leave': toast('Saved as a draft'); return go('blueprints');
      case 'edit': return go(PAGE[stageNo(was.stage)]);
    }
    if (r.talk !== was) { if (r.got.length) keep(); put(r.talk); }
    say(now.current.misses > 1 ? `${r.say} You can also tap an answer below.` : r.say, r.got);
  }
  const begin = (m: 'voice' | 'type') => {
    now.current.mode = m; setMode(m); const t = now.current.talk;
    say(`${t.exam ? t.content.setup.rows.length ? `Welcome back. We have ${plural(totals(t.content.setup).q)} for ${t.exam} so far.` : `Hi, let’s make the ${t.exam} blueprint.` : 'Hi, I’m HEBA. I’ll ask a few questions and fill in the blueprint for you.'} ${ask(t, ctx())}`);
    if (m === 'type') setTimeout(() => field.current?.focus(), 0);
  };
  useEffect(() => { const live = now; live.current.gone = false; if (!live.current.id) made = ''; return () => { live.current.gone = true; }; }, []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy, voice.live, voice.trouble]);

  const mic = () => { if (!mode) return begin('voice'); if (voice.on === 'listening') return voice.finish(); if (mode !== 'voice') { now.current.mode = 'voice'; setMode('voice'); } voice.listen(); };
  const send = () => { if (!text.trim() || busy) return; voice.hush(); if (!mode) { now.current.mode = 'type'; setMode('type'); } hear(text); };
  const state = busy ? 'thinking' : voice.on || 'idle';
  const problem = !able ? 'This browser can’t listen, so type your answers. Voice works in Chrome, Edge and Safari.' : { denied: 'The microphone is blocked. Allow it in the browser’s address bar, or type your answers.', nomic: 'No microphone found. You can type your answers.', offline: 'The speech service can’t be reached right now. You can type your answers.', silent: 'I didn’t hear anything. Tap the microphone to try again.', '': '' }[voice.trouble];
  const hint = { listening: 'Listening… tap to finish', speaking: 'Tap to answer now', thinking: 'One moment…', idle: mode ? 'Tap to talk' : 'Tap to start' }[state], step = Math.max(1, stageNo(talk.stage)), opts = mode && !busy ? quick(talk, ctx()) : [];
  return <><Nav2 /><div style={{ background: '#fff', padding: '16px 40px', borderBottom: '1px solid var(--line)' }} className="vhead"><div className="row between g16 wrap"><div className="col g4"><div className="crumb"><a href="#blueprints">Blueprints</a> › {courseTitle(course)}</div><div className="row g10 wrap"><h1 style={{ fontSize: 22, fontWeight: 700 }}>{talk.exam ? `${talk.exam} – by voice` : 'Set up a blueprint by voice'}</h1>{talk.exam && <Chip tone="amber">Draft</Chip>}{talk.exam && <span className="t12 green row g4"><Check size={13} />Auto-saved</span>}</div></div>
      <Btn data-tour="byhand" onClick={() => talk.exam ? answer('by hand') : nav('home')}><Keyboard size={16} />{talk.exam ? 'Fill it in by hand' : 'Back to Home'}</Btn></div>
      <div className="st3" style={{ marginTop: 12 }}>{['Questions', 'Map components', 'Check & publish'].flatMap((t, i) => { const c = i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''; return [i > 0 && <hr key={`h${t}`} className={i < step ? 'done' : ''} />, <span key={t} className={c} aria-current={c === 'cur' ? 'step' : undefined}><i>{c === 'done' ? <Check size={15} strokeWidth={3} /> : i + 1}</i><em>{t}</em></span>]; })}</div></div>
    <main className="talk"><section className="card chat" aria-label="Conversation"><div className="log" ref={log}>
      {!mode ? <div className="hello"><span className="orb big"><Sparkle size={30} fill="currentColor" /></span><h2 className="t24">{talk.exam ? 'Let’s build it together' : 'Tell me about your exam'}</h2><p className="t15 muted">I ask one question at a time and fill in the blueprint while you answer. Nothing is published until you say so.</p>
          <div className="row g12 wrap" style={{ justifyContent: 'center' }}>{able && <Btn pri onClick={() => begin('voice')}><Mic size={16} />Start talking</Btn>}<Btn pri={!able} onClick={() => begin('type')}><Keyboard size={16} />Type instead</Btn></div>
          <p className="t12 subtle">{able ? 'Your browser turns your speech into text. Some browsers, like Chrome, send the sound to their own speech service to do this. ' : `${problem} `}This is a prototype: HEBA.ai follows set rules here and is not a live AI.</p></div>
        : <div role="log" aria-live="polite" className="col g14">{msgs.map((m, i) => <div key={m.id} className={m.me ? 'say me' : 'say'}>{!m.me && <span className="orb tiny"><Sparkle size={13} fill="currentColor" /></span>}<div className="col g8">{!!m.got?.length && <div className="row g6 wrap">{m.got.map(g => <Chip key={g} tone="green"><Check size={12} />{g}</Chip>)}{i === msgs.length - 1 && past.length > 0 && <Link className="t12 row g4" onClick={() => { voice.hush(); hear('Undo'); }}><Undo2 size={13} />Undo</Link>}</div>}<div className="bubble">{m.text}</div></div></div>)}
          {voice.live && <div className="say me"><div className="bubble live">{voice.live}</div></div>}{busy && <div className="say"><span className="orb tiny"><Sparkle size={13} fill="currentColor" /></span><div className="bubble dots" aria-label="Thinking"><i /><i /><i /></div></div>}</div>}
    </div>
      {opts.length > 0 && <div className="quick" aria-label="Quick answers">{opts.filter(Boolean).map(o => <button type="button" className="pill" key={o} onClick={() => { voice.hush(); hear(o); }}>{o}</button>)}</div>}
      {mode && problem && <div className="note amber row g8" role="status" style={{ margin: '0 20px 12px' }}><span className="grow">{problem}</span></div>}
      <div className="dock" data-tour="dock"><div className="col g4 center" style={{ alignItems: 'center' }}><button type="button" className={`orb mic ${state}`} disabled={!able || busy} aria-label={hint} onClick={mic}>{state === 'listening' ? <Square size={18} fill="currentColor" /> : <Mic size={22} />}</button></div>
        <div className="col g4 grow"><span className="t12 subtle row g6">{able ? hint : 'Type your answer'}{state === 'listening' && <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}</span>
          <form className="row g8" onSubmit={e => { e.preventDefault(); send(); }}><input ref={field} className="field grow" aria-label="Your answer" placeholder={mode ? 'Or type here…' : 'Or type here, like “Quiz 2”'} value={text} onChange={e => { if (voice.on) voice.hush(); setText(e.target.value); }} /><button type="submit" className="icon send" aria-label="Send" disabled={!text.trim() || busy}><Send size={17} /></button>
            <button type="button" className="icon" aria-label={mute ? 'Turn HEBA’s voice on' : 'Turn HEBA’s voice off'} aria-pressed={mute} onClick={() => { setMute(!mute); now.current.mute = !mute; if (!mute && voice.on === 'speaking') { voice.hush(); listen(); } }}>{mute ? <VolumeX size={18} /> : <Volume2 size={18} />}</button></form></div></div>
    </section><Preview talk={talk} /></main></>;
}

/** The blueprint so far. It changes with every answer. */
function Preview({ talk: { content: c, course } }: { talk: Talk }) {
  const t = totals(c.setup), qs = questionsOf(c.setup), mapped = qs.some(q => c.map[q.key]?.topic), s = mapped ? spread(course, c) : null, k = mapped ? checks(course, c) : null;
  const box = (name: string, v: number | null) => <div className="col center" key={name}><b className="t24 ink">{v ?? '–'}</b><span className="t12 subtle">{name}</span></div>;
  const lines = (title: string, l: { label: string; qs: unknown[]; pct: number }[], max = Math.max(1, ...l.map(x => x.qs.length))) => <div className="col g8"><b className="caps">{title}</b>{l.map(x => <div key={x.label} className="pl"><span className="t13">{x.label}</span><Bar pct={x.qs.length / max * 100} /><b className="t13" style={{ textAlign: 'right' }}>{x.qs.length}</b></div>)}</div>;
  return <aside className="card col preview" data-tour="preview" aria-label="Your blueprint so far"><div className="row between"><h2 className="t18">Your blueprint</h2>{k && <Chip tone={k.ok ? 'green' : 'amber'}>{k.ok ? 'Ready to publish' : `${k.list.length - k.passed} to fix`}</Chip>}</div>
    <div className="tot" key={`${t.q}|${t.marks}|${t.time}`}>{box('Questions', t.q)}{box('Marks', t.marks)}{box('Minutes', t.time)}</div>
    {c.setup.rows.length ? <div className="scroll"><table className="table"><thead><tr><th>Type</th><th>Count</th><th>Marks</th><th>Min</th></tr></thead><tbody>{c.setup.rows.map(r => { const subs = r.groups.flat(), one = (l: (string | number | null)[]) => { const u = [...new Set(l.map(x => x === null || x === '' ? '–' : String(x)))]; return u.length > 1 ? 'Mixed' : u[0] ?? '–'; }; return <tr key={r.id}><td>{TYPE_NAME[r.type]}</td><td>{r.type === 'CSAQ' ? `${r.groups.map(g => g.length).join(' + ')} sub-q` : rowCount(r)}</td><td>{one(r.type === 'CSAQ' ? subs.map(x => marksOf(c.setup, x.marks)) : [marksOf(c.setup, r.marks)])}</td><td>{one(r.type === 'CSAQ' ? subs.map(x => x.time) : [r.time])}</td></tr>; })}</tbody></table></div>
      : <div className="t13 subtle center" style={{ padding: '24px 12px', border: '1px dashed var(--line2)', borderRadius: 8 }}>Question types show up here as you answer.</div>}
    {s ? <>{lines('By topic', s.topic)}{lines('By CLO', s.clo)}{lines('By level', s.cat.filter(x => x.qs.length))}</> : c.setup.rows.length > 0 && <div className="t13 subtle">Topics, CLOs and levels come next.</div>}
    {k && <div className="col g6" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}><b className="caps">Checks</b>{k.list.map(x => <div key={x.text} className="row g8 t13"><span className={x.ok ? 'green' : 'red'} style={{ display: 'flex' }}>{x.ok ? <CircleCheck size={15} /> : <X size={15} />}</span><span className="grow">{x.text}</span><span className="subtle">{x.val}</span></div>)}</div>}</aside>;
}
