import { useSyncExternalStore } from 'react';

/** Views live in the hash (#map-bp1), so links work on any static host and the browser’s Back button works. */
export interface Route { name: string; id: string }
const parse = (h: string): Route => { const s = h.replace(/^#/, '') || 'home', i = s.indexOf('-'); return i < 0 ? { name: s, id: '' } : { name: s.slice(0, i), id: s.slice(i + 1) }; };
let current = '', guard: ((go: () => void) => void) | null = null;
const subs = new Set<() => void>();
const show = (h: string) => { current = h; window.scrollTo(0, 0); subs.forEach(f => f()); };
if (typeof window !== 'undefined') {
  current = location.hash;
  addEventListener('hashchange', () => {
    const next = location.hash; if (next === current) return;
    if (guard) { const go = guard; history.replaceState(null, '', current || '#home'); go(() => { guard = null; location.hash = next; }); return; }
    show(next);
  });
}
/** While work is unsaved, leaving the page first calls this with a “go on” function. */
export const setGuard = (g: typeof guard) => { guard = g; };
export const href = (name: string, id = '') => `#${name}${id && `-${id}`}`;
export const nav = (name: string, id = '') => { location.hash = href(name, id); };
export const force = (name: string, id = '') => { guard = null; nav(name, id); };
export const useRoute = () => parse(useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => current, () => ''));
/** Change the address without leaving the page (used after a link opened a panel). */
export const replace = (name: string, id = '') => { current = href(name, id); history.replaceState(null, '', current); subs.forEach(f => f()); };
