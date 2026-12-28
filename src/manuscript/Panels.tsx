import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatReadingTime } from './readingTime';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Image as ImageIcon, SeparatorHorizontal, Heading2, X } from 'lucide-react';
import { db } from '../data/db';
import { today } from '../data/ids';
import { updateBook } from '../data/repo';
import { docToText } from '../data/text';
import type { Book, Settings } from '../data/types';
import { useSettings } from '../shell/useSettings';
import { BackupSection } from '../shell/BackupModal';
import './manuscript.css';

export function PanelShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <section className="panel" aria-label={title}>
      <div className="panel-head">
        <span>{title}</span>
        <button className="icon-btn" title="Close panel" aria-label="Close panel" onClick={onClose}><X size={16} /></button>
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

const fmt = (n: number) => Math.round(n).toLocaleString();

function Bar({ value, goal }: { value: number; goal: number }) {
  const pct = goal > 0 ? Math.min(100, (value / goal) * 100) : 0;
  return <div className="ms-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${pct}%` }} /></div>;
}

function GoalInput({ label, value, onCommit }: { label: string; value: number; onCommit: (n: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const commit = () => { const n = Math.max(0, Math.floor(Number(v) || 0)); setV(String(n)); if (n !== value) onCommit(n); };
  return (
    <div className="field">
      <label>{label}</label>
      <input className="input" type="number" min={0} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
    </div>
  );
}

function dayShift(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

// ---------- Goals & insights ----------
export function GoalsPanel({ book, onClose }: { book: Book; onClose: () => void }) {
  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(book.id).filter((c) => !c.trashedAt).toArray(), [book.id]) ?? [];
  const days = useLiveQuery(() => db.writingDays.where('bookId').equals(book.id).toArray(), [book.id]) ?? [];
  const total = chapters.reduce((s, c) => s + c.wordCount, 0);
  const t = today();
  const todayWords = Math.max(0, days.find((d) => d.date === t)?.words ?? 0);
  const written = chapters.filter((c) => c.wordCount > 0).length;
  const avg = chapters.length ? total / chapters.length : 0;
  const active = new Set(days.filter((d) => d.words > 0).map((d) => d.date));
  let streak = 0;
  let cursor = active.has(t) ? t : dayShift(t, -1);
  while (active.has(cursor)) { streak++; cursor = dayShift(cursor, -1); }
  const stats: [string, string][] = [
    ['Total words', fmt(total)], ['Words today', fmt(todayWords)], ['Chapters', `${chapters.length} (${written} written)`],
    ['Avg words / chapter', fmt(avg)], ['Estimated pages', fmt(total / 250)], ['Reading time', formatReadingTime(total)],
  ];
  return (
    <PanelShell title="Goals & insights" onClose={onClose}>
      <div className="ms-stat-grid">
        {stats.map(([k, v]) => <div className="ms-stat" key={k}><b>{v}</b><span>{k}</span></div>)}
      </div>
      <div className="ms-stat" style={{ marginBottom: 16 }}><b>{streak} day{streak === 1 ? '' : 's'}</b><span>Current writing streak</span></div>
      {book.dailyGoal > 0 && <><div className="small muted">Today: {fmt(todayWords)} / {fmt(book.dailyGoal)}</div><Bar value={todayWords} goal={book.dailyGoal} /></>}
      {book.projectGoal > 0 && <><div className="small muted">Project: {fmt(total)} / {fmt(book.projectGoal)}</div><Bar value={total} goal={book.projectGoal} /></>}
      <GoalInput label="Daily goal (words, 0 = none)" value={book.dailyGoal} onCommit={(n) => updateBook(book.id, { dailyGoal: n })} />
      <GoalInput label="Project goal (words, 0 = none)" value={book.projectGoal} onCommit={(n) => updateBook(book.id, { projectGoal: n })} />
    </PanelShell>
  );
}

// ---------- Timeline ----------
export function TimelinePanel({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const days = useLiveQuery(() => db.writingDays.where('bookId').equals(bookId).toArray(), [bookId]) ?? [];
  const sorted = [...days].sort((a, b) => b.date.localeCompare(a.date));
  const last30 = useMemo(() => {
    const t = today();
    const map = new Map(days.map((d) => [d.date, d.words]));
    return Array.from({ length: 30 }, (_, i) => { const date = dayShift(t, i - 29); return { date, words: Math.max(0, map.get(date) ?? 0) }; });
  }, [days]);
  const max = Math.max(1, ...last30.map((d) => d.words));
  return (
    <PanelShell title="Writing timeline" onClose={onClose}>
      <div className="small muted" style={{ marginBottom: 6 }}>Last 30 days</div>
      <div className="ms-chart" role="img" aria-label="Words written per day over the last 30 days">
        {last30.map((d) => <div key={d.date} className={d.words === 0 ? 'zero' : ''} title={`${d.date}: ${d.words} words`} style={{ height: `${Math.max(3, (d.words / max) * 100)}%` }} />)}
      </div>
      {sorted.length === 0 && <div className="muted small">No writing recorded yet.</div>}
      {sorted.map((d) => (
        <div className="ms-list-row" key={d.id}>
          <span>{d.date}</span>
          <span><b style={{ color: d.words >= 0 ? 'var(--success)' : 'var(--danger)' }}>{d.words >= 0 ? '+' : ''}{fmt(d.words)}</b> <span className="muted small">/ {fmt(d.total)}</span></span>
        </div>
      ))}
    </PanelShell>
  );
}

// ---------- Find & replace ----------
interface Range { from: number; to: number }

export function findInDoc(doc: PMNode, query: string, caseSensitive: boolean): Range[] {
  if (!query) return [];
  const q = caseSensitive ? query : query.toLowerCase();
  const out: Range[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    let text = '';
    const segs: { start: number; pos: number; len: number }[] = [];
    node.forEach((child, offset) => {
      if (child.isText && child.text) {
        segs.push({ start: text.length, pos: pos + 1 + offset, len: child.text.length });
        text += child.text;
      } else {
        text += '\n'; // keep offsets aligned for inline non-text nodes
        segs.push({ start: text.length - 1, pos: pos + 1 + offset, len: 1 });
      }
    });
    const hay = caseSensitive ? text : text.toLowerCase();
    const toPos = (idx: number, end: boolean) => {
      for (const s of segs) {
        if (idx >= s.start && (idx < s.start + s.len || (end && idx === s.start + s.len))) return s.pos + (idx - s.start);
      }
      return -1;
    };
    let i = hay.indexOf(q);
    while (i !== -1) {
      const from = toPos(i, false);
      const to = toPos(i + q.length, true);
      if (from >= 0 && to >= 0) out.push({ from, to });
      i = hay.indexOf(q, i + Math.max(1, q.length));
    }
    return false;
  });
  return out;
}

function countIn(text: string, query: string, cs: boolean): number {
  if (!query) return 0;
  const h = cs ? text : text.toLowerCase();
  const q = cs ? query : query.toLowerCase();
  let n = 0;
  let i = h.indexOf(q);
  while (i !== -1) { n++; i = h.indexOf(q, i + q.length); }
  return n;
}

export function FindPanel({ editor, bookId, chapterId, onClose }: { editor: Editor; bookId: string; chapterId: string; onClose: () => void }) {
  const nav = useNavigate();
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [cs, setCs] = useState(false);
  const [whole, setWhole] = useState(false);
  const [, bump] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); inputRef.current?.select(); }, []);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    editor.on('update', f);
    editor.on('selectionUpdate', f);
    return () => { editor.off('update', f); editor.off('selectionUpdate', f); };
  }, [editor]);
  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]) ?? [];

  const matches = findInDoc(editor.state.doc, find, cs);
  const sel = editor.state.selection;
  const curIdx = matches.findIndex((m) => m.from === sel.from && m.to === sel.to);

  const goTo = (m: Range) => editor.chain().focus().setTextSelection({ from: m.from, to: m.to }).scrollIntoView().run();
  const next = () => {
    if (!matches.length) return;
    const m = matches.find((x) => x.from >= sel.to && !(x.from === sel.from && x.to === sel.to)) ?? matches[0];
    goTo(m);
  };
  const replaceRange = (m: Range) => {
    if (replace === '') editor.chain().focus().deleteRange(m).run();
    else editor.chain().focus().insertContentAt(m, replace).run();
  };
  const doReplace = () => {
    if (curIdx >= 0) { replaceRange(matches[curIdx]); setTimeout(next, 0); } else next();
  };
  const replaceAll = () => {
    if (!matches.length) return;
    let ch = editor.chain().focus();
    for (const m of [...matches].reverse()) ch = replace === '' ? ch.deleteRange(m) : ch.insertContentAt(m, replace);
    ch.run();
  };

  const manuscriptHits = whole && find
    ? chapters.map((c) => ({ c, n: c.id === chapterId ? matches.length : countIn(docToText(c.content), find, cs) })).filter((x) => x.n > 0)
    : [];

  return (
    <PanelShell title="Find & replace" onClose={onClose}>
      <div className="field"><label>Find</label>
        <input ref={inputRef} className="input" value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && next()} placeholder="Search…" /></div>
      <div className="field"><label>Replace with</label>
        <input className="input" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replacement" /></div>
      <label className="ms-check"><input type="checkbox" checked={cs} onChange={(e) => setCs(e.target.checked)} /> Case sensitive</label>
      <label className="ms-check"><input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /> Search whole manuscript</label>
      <div className="small muted" style={{ marginBottom: 8 }} aria-live="polite">{find ? `${matches.length} match${matches.length === 1 ? '' : 'es'} in this chapter` : 'Type to search'}</div>
      <div className="ms-btn-row">
        <button className="btn sm" onClick={next} disabled={!matches.length}>Find next</button>
        <button className="btn sm" onClick={doReplace} disabled={!matches.length}>Replace</button>
        <button className="btn sm" onClick={replaceAll} disabled={!matches.length}>Replace all</button>
      </div>
      {whole && find && (
        <>
          <div className="menu-label" style={{ padding: 0, marginBottom: 4 }}>Chapters with matches</div>
          {manuscriptHits.length === 0 && <div className="small muted">No matches.</div>}
          {manuscriptHits.map(({ c, n }) => (
            <button key={c.id} className="ms-list-row link" onClick={() => nav(`/book/${bookId}/chapter/${c.id}`)}>
              <span>{c.title || 'Untitled'}</span><span className="muted small">{n}</span>
            </button>
          ))}
        </>
      )}
    </PanelShell>
  );
}

// ---------- Insert ----------
export function InsertPanel({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { if (typeof r.result === 'string') editor.chain().focus().setImage({ src: r.result, alt: f.name }).run(); };
    r.readAsDataURL(f);
    if (fileRef.current) fileRef.current.value = '';
  };
  return (
    <PanelShell title="Insert" onClose={onClose}>
      <div style={{ display: 'grid', gap: 8 }}>
        <button className="btn" onClick={() => editor.chain().focus().setSceneBreak().run()}><SeparatorHorizontal size={15} /> Scene break</button>
        <button className="btn" onClick={() => fileRef.current?.click()}><ImageIcon size={15} /> Image…</button>
        <button className="btn" onClick={() => editor.chain().focus().setSceneBreak().insertContent({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'New section' }] }).run()}><Heading2 size={15} /> Page break with heading</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </PanelShell>
  );
}

// ---------- Settings ----------
export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const [s, save] = useSettings();
  const seg = <K extends 'theme' | 'editorFont'>(key: K, opts: Settings[K][]) => (
    <div className="ms-seg">
      {opts.map((o) => <button key={o} className={`btn sm${s[key] === o ? ' on' : ''}`} aria-pressed={s[key] === o} onClick={() => save({ [key]: o } as Partial<Settings>)}>{o}</button>)}
    </div>
  );
  return (
    <PanelShell title="Editor settings" onClose={onClose}>
      <div className="field"><label>Theme</label>{seg('theme', ['light', 'dark', 'system'])}</div>
      <div className="field"><label>Editor font</label>{seg('editorFont', ['serif', 'sans', 'mono'])}</div>
      <div className="field"><label>Font size: {s.editorFontSize}px</label>
        <input className="ms-range" type="range" min={14} max={26} value={s.editorFontSize} onChange={(e) => save({ editorFontSize: Number(e.target.value) })} /></div>
      <div className="field"><label>Editor width: {s.editorWidth}px</label>
        <input className="ms-range" type="range" min={560} max={960} step={10} value={s.editorWidth} onChange={(e) => save({ editorWidth: Number(e.target.value) })} /></div>
      <label className="ms-check"><input type="checkbox" checked={s.focusMode} onChange={(e) => save({ focusMode: e.target.checked })} /> Focus mode (hide toolbar while typing)</label>
      <BackupSection />
    </PanelShell>
  );
}

export function ChapterMissing({ bookId }: { bookId: string }) {
  return <div className="empty"><div><h2>Chapter not found</h2><p>It may have been deleted.</p><Link className="btn" to={`/book/${bookId}`}>Back to manuscript</Link></div></div>;
}
