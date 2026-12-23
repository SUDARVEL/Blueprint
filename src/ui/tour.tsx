'use client';
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { Btn, Link, useDialog } from './kit';
import { X } from './icons';
import { useRoute } from './router';

/** Coach marks: each page explains itself once, step by step. Targets are marked with data-tour. */
interface Step { at: string; title: string; text: string }
const TOURS: Record<string, Step[]> = {
  home: [
    { at: 'create', title: 'Start a blueprint here', text: 'A blueprint is the plan for an exam: question types, marks, time and what each CLO tests.' },
    { at: 'voice', title: 'Or just talk', text: 'HEBA.ai asks one question at a time and fills in the whole blueprint while you answer.' },
    { at: 'todo', title: 'What needs you', text: 'Blueprints you were asked for, and drafts you have not finished. Newest first.' },
    { at: 'courses', title: 'Your courses', text: 'Open a course to see all its blueprints for the year.' },
    { at: 'account', title: 'See tips again', text: 'Open this menu to show the tips again or to switch to the assessment author.' },
  ],
  setup: [
    { at: 'targets', title: 'Set your targets', text: 'Type the total questions, marks and time you are aiming for. This is optional.' },
    { at: 'types', title: 'Add question types', text: 'Add MCQ, True / False, SAQ or CSAQ. Then set how many, and the marks and time for each.' },
    { at: 'summary', title: 'Check as you go', text: 'The totals change while you type, and we tell you if something does not add up.' },
    { at: 'next', title: 'Then map them', text: 'This turns on when everything adds up. Your work is saved for you.' },
  ],
  map: [
    { at: 'suggest', title: 'Get a head start', text: 'Fills in topics, CLOs and levels for every question. Change anything you like.' },
    { at: 'targets', title: 'Set targets', text: 'Type how many questions each topic and CLO should have. The count fills in while you map.' },
    { at: 'tabs', title: 'Map your way', text: 'Work by topic, by CLO or question by question. They all change the same plan.' },
    { at: 'progress', title: 'See what is left', text: 'When every question has a topic and a CLO, you can go to Review.' },
  ],
  review: [
    { at: 'checks', title: 'Checked for you', text: 'Anything red needs a fix before you can publish. The link takes you to the right place.' },
    { at: 'rules', title: 'Rules for faculty', text: 'Choose whether papers must follow this blueprint, and whether faculty can swap questions.' },
    { at: 'publish', title: 'Publish when ready', text: 'Faculty can then pick this blueprint when they make a paper. You can still edit it later.' },
  ],
  assist: [
    { at: 'dock', title: 'Talk or type', text: 'Tap the microphone and answer in your own words, or type. Both do the same thing.' },
    { at: 'preview', title: 'Watch it fill in', text: 'Every answer shows up here right away. If something is wrong, say “undo” or just correct it.' },
    { at: 'byhand', title: 'Switch any time', text: 'Go to the normal pages whenever you like. Everything so far is kept.' },
  ],
  author: [
    { at: 'filter', title: 'Find your exam', text: 'Pick the year, course and exam to see its papers.' },
    { at: 'newpaper', title: 'Make a paper', text: 'Start from a published blueprint, so the questions, marks and time are already planned.' },
    { at: 'papers', title: 'Your papers', text: 'Open a paper to keep writing. You can see which blueprint each one follows.' },
  ],
  paper: [
    { at: 'marks', title: 'Marks', text: 'Give every question of a type the same marks, or set them one by one.' },
    { at: 'rail', title: 'Add questions', text: 'Write them yourself, pick from the question bank or let HEBA.ai suggest them.' },
  ],
};
const KEY = 'digiassess-tips-v1';
const read = (): string[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const write = (l: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage blocked: tips show again next time */ } };
let asked = 0; const subs = new Set<() => void>();
/** Show the tips of the page that is open, also when they were seen before. */
export const showTips = () => { asked++; subs.forEach(f => f()); };
export const resetTips = () => write([]);

const find = (at: string) => { const e = document.querySelector<HTMLElement>(`[data-tour="${at}"]`); return e && e.getClientRects().length ? e : null; };
export function Tour() {
  const { name } = useRoute(), call = useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => asked, () => 0);
  const [run, setRun] = useState<{ name: string; steps: Step[] } | null>(null), [seenCall, setSeenCall] = useState(0);
  useEffect(() => {
    setRun(null); const all = TOURS[name], again = call !== seenCall; if (!all || (!again && read().includes(name))) return;
    // Wait until the page is drawn and no dialog is open.
    const start = () => { if (document.querySelector('[role=dialog]')) return false; const steps = all.filter(s => find(s.at)); if (!steps.length) return false; setSeenCall(call); setRun({ name, steps }); return true; };
    const t = setInterval(() => { if (start()) clearInterval(t); }, again ? 60 : 500);
    return () => clearInterval(t);
    // seenCall only remembers which request was answered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, call]);
  if (!run || run.name !== name) return null;
  const end = (every?: boolean) => { write([...new Set([...read(), ...(every ? Object.keys(TOURS) : [name])])]); setRun(null); };
  return <Mark key={`${name}${call}`} steps={run.steps} onEnd={end} />;
}

const GAP = 12, PAD = 6;
function Mark({ steps, onEnd }: { steps: Step[]; onEnd: (every?: boolean) => void }) {
  const [i, setI] = useState(0), s = steps[i], last = i === steps.length - 1, ref = useDialog(() => onEnd());
  const [hole, setHole] = useState({ x: 0, y: 0, w: 0, h: 0 }), [pos, setPos] = useState<{ left: number; top: number; side: string; arrow: number } | null>(null);
  useLayoutEffect(() => {
    const el = find(s.at); if (el) { const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 60) el.scrollIntoView({ block: r.height > innerHeight * .6 ? 'start' : 'center' }); }
    let id = 0, before = '';
    // Follow the target while the page scrolls, resizes or changes.
    const place = () => {
      id = requestAnimationFrame(place); const e = find(s.at), box = ref.current; if (!e || !box) return;
      const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight, w = box.offsetWidth, h = box.offsetHeight, now = [r.x, r.y, r.width, r.height, W, H, w, h].map(Math.round).join(); if (now === before) return; before = now;
      const x = Math.max(4, r.left - PAD), y = Math.max(4, r.top - PAD), x2 = Math.min(W - 4, r.right + PAD), y2 = Math.min(H - 4, r.bottom + PAD), mid = (a: number, b: number, size: number, max: number) => Math.max(12, Math.min((a + b) / 2 - size / 2, max - size - 12));
      setHole({ x, y, w: x2 - x, h: y2 - y });
      const left = mid(x, x2, w, W), top = mid(y, y2, h, H);
      if (y2 + GAP + h < H - 8) setPos({ side: 'below', left, top: y2 + GAP, arrow: (x + x2) / 2 - left });
      else if (y - GAP - h > 8) setPos({ side: 'above', left, top: y - GAP - h, arrow: (x + x2) / 2 - left });
      else if (x2 + GAP + w < W - 8) setPos({ side: 'right', left: x2 + GAP, top, arrow: (y + y2) / 2 - top });
      else if (x - GAP - w > 8) setPos({ side: 'left', left: x - GAP - w, top, arrow: (y + y2) / 2 - top });
      else setPos({ side: 'in', left, top: H - h - 16, arrow: 0 });
    };
    place(); return () => cancelAnimationFrame(id);
  }, [s, ref]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !last) setI(i + 1); if (e.key === 'ArrowLeft' && i) setI(i - 1); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [i, last]);
  const size = pos ? { below: { left: pos.arrow }, above: { left: pos.arrow }, left: { top: pos.arrow }, right: { top: pos.arrow }, in: { display: 'none' } }[pos.side] : undefined;
  return <div className="tour"><div className="hole" style={{ left: hole.x, top: hole.y, width: hole.w, height: hole.h }} />
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`Tip ${i + 1} of ${steps.length}: ${s.title}`} tabIndex={-1} className="mark" style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}>
      <i className={`tail ${pos?.side ?? ''}`} style={size} />
      <div className="row between g8"><b className="t16 ink">{s.title}</b><button type="button" className="icon" aria-label="Close tips" onClick={() => onEnd()}><X size={18} /></button></div>
      <p className="muted" aria-live="polite">{s.text}</p>
      <div className="row g8"><span className="t12 subtle grow">{i + 1} of {steps.length}</span>{i > 0 ? <Btn sm onClick={() => setI(i - 1)}>Back</Btn> : steps.length > 1 && <Link className="t12" onClick={() => onEnd(true)}>Don&apos;t show tips</Link>}<Btn sm pri onClick={() => last ? onEnd() : setI(i + 1)}>{last ? 'Got it' : 'Next'}</Btn></div>
    </div></div>;
}
