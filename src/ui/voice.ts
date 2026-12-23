import { useCallback, useEffect, useRef, useState } from 'react';

/** The browser’s own speech tools. Not every browser has them, so typing always works too. */
interface Result { isFinal: boolean; 0: { transcript: string } }
interface Recogniser { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<Result> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start(): void; stop(): void; abort(): void }
type Maker = new () => Recogniser;
const maker = (): Maker | undefined => { const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const canListen = () => !!maker();
export const canSpeak = () => 'speechSynthesis' in window;
export type Trouble = '' | 'denied' | 'silent' | 'offline' | 'nomic';
const QUIET = 1500, WAIT = 9000;

export function useVoice(onHeard: (text: string) => void) {
  const [on, setOn] = useState<'' | 'listening' | 'speaking'>(''), [live, setLive] = useState(''), [trouble, setTrouble] = useState<Trouble>('');
  const rec = useRef<Recogniser | null>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), heard = useRef(onHeard), turn = useRef(0); heard.current = onHeard;
  const hush = useCallback(() => {
    turn.current++; clearTimeout(timer.current); if (canSpeak()) speechSynthesis.cancel();
    const r = rec.current; rec.current = null; if (r) { r.onend = r.onresult = r.onerror = null; try { r.abort(); } catch { /* already stopped */ } }
    setOn(''); setLive('');
  }, []);
  const listen = useCallback(() => {
    hush(); setTrouble(''); const M = maker(); if (!M) return;
    const r = new M(); let text = '', problem: Trouble = '';
    r.lang = navigator.language.startsWith('en') ? navigator.language : 'en-US'; r.continuous = true; r.interimResults = true;
    const until = (ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => { try { r.stop(); } catch { /* already stopped */ } }, ms); };
    r.onresult = e => { text = Array.from(e.results).map(x => x[0].transcript.trim()).join(' ').trim(); setLive(text); until(QUIET); };
    r.onerror = e => { problem = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'audio-capture' ? 'nomic' : e.error === 'network' ? 'offline' : e.error === 'aborted' ? '' : 'silent'; };
    r.onend = () => { clearTimeout(timer.current); rec.current = null; setOn(''); setLive(''); if (text) heard.current(text); else setTrouble(problem || 'silent'); };
    try { r.start(); rec.current = r; setOn('listening'); until(WAIT); } catch { setTrouble('silent'); }
  }, [hush]);
  /** Say something, then call `then`. Some browsers never report the end of speech, so there is a time limit. */
  const speak = useCallback((text: string, then: () => void) => {
    hush(); if (!canSpeak() || !text) { then(); return; }
    const my = turn.current, done = () => { if (my !== turn.current) return; turn.current++; clearTimeout(timer.current); setOn(''); then(); };
    const u = new SpeechSynthesisUtterance(text.replace(/[“”]/g, '').replace(/CLOs/g, 'C L Ohs').replace(/\bCLO (\d)\.(\d)/g, 'C L O $1 point $2').replace(/True \/ False/g, 'true or false')); u.rate = 1.05; u.lang = 'en-US';
    const v = speechSynthesis.getVoices().filter(x => x.lang.startsWith('en')); const best = v.find(x => /natural|google us|samantha|aria|jenny/i.test(x.name)) ?? v[0]; if (best) { u.voice = best; u.lang = best.lang; }
    u.onend = done; u.onerror = done; timer.current = setTimeout(() => { speechSynthesis.cancel(); done(); }, 3000 + text.length * 95);
    setOn('speaking'); speechSynthesis.speak(u);
  }, [hush]);
  const finish = useCallback(() => { try { rec.current?.stop(); } catch { /* already stopped */ } }, []);
  useEffect(() => hush, [hush]);
  return { on, live, trouble, listen, speak, hush, finish };
}
