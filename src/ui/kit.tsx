import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { Check, ChevronDown, CircleCheck, Info, Minus, X } from './icons';

type B = ButtonHTMLAttributes<HTMLButtonElement> & { pri?: boolean; sm?: boolean };
export const Btn = ({ pri, sm, className = '', ...p }: B) => <button type="button" className={`btn ${pri ? 'pri' : ''} ${sm ? 'sm' : ''} ${className}`} {...p} />;
export const Link = ({ className = '', ...p }: B) => <button type="button" className={`link ${className}`} {...p} />;
export const Chip = ({ tone = '', children }: { tone?: string; children: ReactNode }) => <span className={`chip ${tone}`}>{children}</span>;
export const Bar = ({ pct, color }: { pct: number; color?: string }) => <div className="bar"><i style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} /></div>;
export const Tip = ({ title, children }: { title: string; children: ReactNode }) => <span className="tip" tabIndex={0} aria-label={title}><Info size={13} /><span><b>{title}</b><br />{children}</span></span>;

export function CheckBox({ on, some, sm, label, onChange, disabled }: { on: boolean; some?: boolean; sm?: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <button type="button" role="checkbox" aria-checked={some ? 'mixed' : on} aria-label={label} disabled={disabled} className={`check ${sm ? 'sm' : ''} ${on || some ? 'on' : ''}`} onClick={e => { e.stopPropagation(); onChange(!on); }}>{some ? <Minus size={sm ? 11 : 14} strokeWidth={3} /> : on && <Check size={sm ? 11 : 15} strokeWidth={3} />}</button>;
}
export const Switch = ({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;

export function Select({ value, options, onChange, label, placeholder, small, style, disabled }: { value: string; options: (string | [string, string])[]; onChange: (v: string) => void; label: string; placeholder?: string; small?: boolean; style?: CSSProperties; disabled?: boolean }) {
  return <span className={`sel ${small ? 's' : ''} ${value ? '' : 'empty'}`} style={style}><select aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
    {placeholder !== undefined && <option value="">{placeholder}</option>}
    {options.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{t}</option>; })}
  </select><ChevronDown size={small ? 13 : 16} /></span>;
}
export function Unit({ value, unit, onChange, label, placeholder, off, bad, width }: { value: string; unit?: string; onChange?: (v: string) => void; label: string; placeholder?: string; off?: boolean; bad?: boolean; width?: number }) {
  return <label className={`unit ${off ? 'off' : ''} ${bad ? 'bad' : ''}`} style={{ width }}><input aria-label={label} aria-invalid={bad} inputMode="decimal" value={value} placeholder={placeholder} disabled={off} onChange={e => onChange?.(e.target.value.replace(/[^\d.]/g, ''))} />{unit && <span>{unit}</span>}</label>;
}

/** Keeps Tab inside the dialog, closes on Escape, gives focus back afterwards. */
export function useDialog(onClose?: () => void) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null; ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      const all = document.querySelectorAll('[role=dialog]'); if (all[all.length - 1] !== ref.current) return;
      if (e.key === 'Escape') { e.stopPropagation(); close.current?.(); }
      if (e.key !== 'Tab') return;
      const f = [...ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select,textarea,a[href]')]; if (!f.length) return;
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === ref.current)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener('keydown', key); return () => { removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return ref;
}
export function Dialog({ label, width = 600, onClose, children, className = '', author, drawer }: { label: string; width?: number; onClose?: () => void; children: ReactNode; className?: string; author?: boolean; drawer?: boolean }) {
  const ref = useDialog(onClose);
  return <div className={`veil ${author ? 'author' : ''}`} onMouseDown={e => { if (e.target === e.currentTarget) onClose?.(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={drawer ? 'drawer' : `dlg ${className}`} style={{ maxWidth: drawer ? undefined : width, outline: 0 }}>{children}</div></div>;
}
export const Close = ({ onClick }: { onClick: () => void }) => <button type="button" className="icon" aria-label="Close" onClick={onClick}><X size={20} /></button>;
export function Ask({ title, children, actions, left, onClose, width = 520 }: { title: string; children: ReactNode; actions: ReactNode; left?: ReactNode; onClose: () => void; width?: number }) {
  return <Dialog label={title} width={width} className="ask" onClose={onClose}><div className="col g16"><h2 style={{ fontSize: 20 }}>{title}</h2><div className="muted">{children}</div><div className="row g10 wrap" style={{ paddingTop: 4 }}>{left}<span className="grow" />{actions}</div></div></Dialog>;
}

export interface Anchor { x: number; y: number; w: number; h: number }
export const anchorOf = (el: Element): Anchor => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
export function Pop({ at, width, label, onClose, children, className = '', end }: { at: Anchor; width: number; label: string; onClose: () => void; children: ReactNode; className?: string; end?: boolean }) {
  const ref = useDialog(onClose), [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden', width });
  useLayoutEffect(() => {
    const place = () => {
      const h = ref.current!.scrollHeight + 2, max = innerHeight - 16, below = innerHeight - at.y - at.h - 12;
      const top = h <= below ? at.y + at.h + 4 : h <= at.y - 12 ? at.y - h - 4 : Math.max(8, innerHeight - Math.min(h, max) - 8);
      const w = Math.min(width, innerWidth - 16);
      setPos({ width: w, maxHeight: max, top, left: Math.max(8, Math.min(end ? at.x + at.w - w : at.x, innerWidth - w - 8)) });
    };
    place(); const o = new ResizeObserver(place); [...ref.current!.children].forEach(c => o.observe(c)); addEventListener('resize', place);
    return () => { o.disconnect(); removeEventListener('resize', place); };
  }, [at, width, end, ref]);
  return <><div style={{ position: 'fixed', inset: 0, zIndex: 59 }} onMouseDown={onClose} /><div ref={ref} role="dialog" aria-label={label} tabIndex={-1} className={`pop ${className}`} style={{ outline: 0, ...pos }}>{children}</div></>;
}

let push: ((m: { text: string; red?: boolean } | null) => void) | null = null;
export const toast = (text: string, red = false) => push?.({ text, red });
export function Toaster() {
  const [m, set] = useState<{ text: string; red?: boolean } | null>(null); push = set;
  useEffect(() => { if (!m) return; const t = setTimeout(() => set(null), 5000); return () => clearTimeout(t); }, [m]);
  return <div role="status" aria-live="polite">{m && <div className={`toast ${m.red ? 'red' : ''}`}><CircleCheck size={20} />{m.text}<button type="button" aria-label="Close message" onClick={() => set(null)}><X size={18} /></button></div>}</div>;
}
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="col g6 center" style={{ padding: '40px 24px', alignItems: 'center' }}><b className="ink t15">{title}</b><div className="t13 subtle" style={{ maxWidth: 500 }}>{children}</div></div>;
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); toast('Link copied'); } catch { toast('Copy is blocked here. Copy the address from the browser bar.', true); } }

/** The HEBA.ai mark: a spark in a blue gradient. */
export function AiMark({ size = 16 }: { size?: number }) {
  const id = useId();
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#3a96f0" /><stop offset=".55" stopColor="#0064c8" /><stop offset="1" stopColor="#0b3f9e" /></linearGradient></defs>
    <path fill={`url(#${id})`} d="M12 1.5c.5 0 .9.3 1 .8l1.2 5.300a3.200 3.200 0 0 0 2.300 2.300l5.200 1.200a1 1 0 0 1 0 1.900l-5.200 1.200a3.200 3.200 0 0 0-2.300 2.300L13 21.700a1 1 0 0 1-2 0l-1.200-5.200a3.200 3.200 0 0 0-2.300-2.300L2.300 13a1 1 0 0 1 0-1.900l5.200-1.200a3.200 3.200 0 0 0 2.300-2.300L11 2.300c.1-.5.500-.8 1-.8Z" /></svg>;
}
