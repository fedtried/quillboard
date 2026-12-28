import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** Simple modal dialog. */
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <span>{title}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Confirm dialog; resolves via callbacks. */
export function Confirm({ title, message, confirmLabel = 'Confirm', danger, onConfirm, onCancel }: { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal title={title} onClose={onCancel} footer={<>
      <button className="btn" onClick={onCancel}>Cancel</button>
      <button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={onConfirm}>{confirmLabel}</button>
    </>}>
      <div>{message}</div>
    </Modal>
  );
}

/** Dropdown menu anchored to its trigger. Rendered through a portal so overflow:hidden parents (sidebars) can't clip it. */
export function Dropdown({ trigger, children, align = 'left' }: { trigger: (open: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number }>({ top: 0 });
  const anchor = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const place = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    setPos(align === 'left' ? { top: r.bottom + 4, left: r.left } : { top: r.bottom + 4, right: window.innerWidth - r.right });
  };
  useEffect(() => {
    if (!open) return;
    place();
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (anchor.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onScroll = (e: Event) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    document.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', onScroll, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Keep the menu on screen if it would overflow the bottom edge.
  useEffect(() => {
    if (!open || !menuRef.current) return;
    const r = menuRef.current.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 8) setPos((p) => ({ ...p, top: Math.max(8, window.innerHeight - r.height - 8) }));
  }, [open, pos.top]);
  return (
    <div ref={anchor} style={{ position: 'relative', display: 'inline-flex' }}>
      {trigger(() => setOpen((o) => !o))}
      {open && createPortal(
        <div ref={menuRef} className="menu" style={{ position: 'fixed', top: pos.top, left: pos.left, right: pos.right, maxHeight: 'calc(100vh - 16px)', overflowY: 'auto' }}>
          {children(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Transient toast; call `toast('Saved')` from anywhere. */
let toastListener: ((msg: string) => void) | null = null;
export function toast(msg: string) { toastListener?.(msg); }
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: number | undefined;
    toastListener = (m) => { setMsg(m); window.clearTimeout(t); t = window.setTimeout(() => setMsg(null), 2200); };
    return () => { toastListener = null; };
  }, []);
  return msg ? <div className="toast">{msg}</div> : null;
}

/** Inline-editable text (click to edit, Enter/blur to commit). */
/** `multiline` lets Enter insert a newline (textarea only); otherwise Enter commits. */
export function InlineEdit({ value, onChange, className, placeholder, as = 'input', multiline = false }: { value: string; onChange: (v: string) => void; className?: string; placeholder?: string; as?: 'input' | 'textarea'; multiline?: boolean }) {
  const [v, setV] = useState(value);
  const focused = useRef(false);
  const cancelled = useRef(false);
  // Don't let a live-query echo overwrite what the user is typing.
  useEffect(() => { if (!focused.current) setV(value); }, [value]);
  const commit = () => {
    focused.current = false;
    if (cancelled.current) { cancelled.current = false; setV(value); return; }
    if (v !== value) onChange(v);
  };
  if (as === 'textarea') {
    return <textarea className={className} value={v} placeholder={placeholder} rows={1} onChange={(e) => setV(e.target.value)} onFocus={() => { focused.current = true; }} onBlur={commit}
      ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !multiline) { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } if (e.key === 'Escape') { cancelled.current = true; (e.target as HTMLTextAreaElement).blur(); } }}
      onInput={(e) => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }} />;
  }
  return <input className={className} value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onFocus={() => { focused.current = true; }} onBlur={commit}
    onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { cancelled.current = true; (e.target as HTMLInputElement).blur(); } }} />;
}

export function useDebouncedCallback<T extends (...args: any[]) => void>(fn: T, ms: number) {
  const t = useRef<number | undefined>(undefined);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  return useRef((...args: Parameters<T>) => {
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => fnRef.current(...args), ms);
  }).current;
}

/** Ask for one line of text. Resolves to null when cancelled. */
let askListener: ((q: { title: string; initial: string; done: (v: string | null) => void }) => void) | null = null;
export function askText(title: string, initial = ''): Promise<string | null> {
  return new Promise((done) => { if (askListener) askListener({ title, initial, done }); else done(null); });
}
export function AskHost() {
  const [q, setQ] = useState<{ title: string; done: (v: string | null) => void } | null>(null);
  const [value, setValue] = useState('');
  useEffect(() => {
    askListener = (next) => { setValue(next.initial); setQ(next); };
    return () => { askListener = null; };
  }, []);
  if (!q) return null;
  const finish = (v: string | null) => { setQ(null); q.done(v); };
  return (
    <Modal title={q.title} onClose={() => finish(null)} footer={<>
      <button className="btn" onClick={() => finish(null)}>Cancel</button>
      <button className="btn primary" onClick={() => finish(value.trim())}>OK</button>
    </>}>
      <input autoFocus className="input" aria-label={q.title} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); finish(value.trim()); } }} />
    </Modal>
  );
}
