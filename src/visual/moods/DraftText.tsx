import { useEffect, useRef, useState, type CSSProperties } from 'react';

interface Props {
  value: string;
  onCommit: (v: string) => void;
  multiline?: boolean;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
  onDone?: () => void;
}

/** Text field that keeps a local draft and commits on blur, Enter/Escape and unmount (so nothing is lost when the field disappears). */
export default function DraftText({ value, onCommit, multiline, className, style, placeholder, autoFocus, ariaLabel, onDone }: Props) {
  const [v, setV] = useState(value);
  const vr = useRef(value);
  const dirty = useRef(false);
  const cb = useRef(onCommit); cb.current = onCommit;
  const el = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => () => { if (dirty.current) { dirty.current = false; cb.current(vr.current); } }, []);
  useEffect(() => { if (!dirty.current) { setV(value); vr.current = value; } }, [value]);
  useEffect(() => {
    if (!autoFocus || !el.current) return;
    el.current.focus();
    const n = el.current.value.length;
    try { el.current.setSelectionRange(n, n); } catch { /* ignore */ }
  }, [autoFocus]);
  const flush = () => { if (dirty.current) { dirty.current = false; cb.current(vr.current); } };
  const common = {
    ref: el, value: v, className, style, placeholder, 'aria-label': ariaLabel,
    onChange: (e: { target: { value: string } }) => { setV(e.target.value); vr.current = e.target.value; dirty.current = true; },
    onBlur: () => { flush(); onDone?.(); },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' || (e.key === 'Enter' && !multiline)) { e.preventDefault(); e.stopPropagation(); (e.target as HTMLElement).blur(); }
    },
  };
  return multiline ? <textarea {...common} /> : <input type="text" {...common} />;
}
