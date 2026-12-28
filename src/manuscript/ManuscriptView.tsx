import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { EditorState } from '@tiptap/pm/state';
import { BarChart3, Download, Pin, Redo2, Search, Settings as SettingsIcon, Target, Undo2, Plus } from 'lucide-react';
import { db } from '../data/db';
import { updateChapter } from '../data/repo';
import { EMPTY_DOC } from '../data/text';
import { useBook } from '../shell/BookContext';
import { useSettings } from '../shell/useSettings';
import { editorExtensions } from '../ui/editorExtensions';
import { InlineEdit, toast, useDebouncedCallback } from '../ui';
import PinnedNotesPanel from '../planning/PinnedNotesPanel';
import ManuscriptSidebar from './ManuscriptSidebar';
import EditorToolbar from './EditorToolbar';
import TocPage from './TocPage';
import { ChapterMissing, FindPanel, GoalsPanel, InsertPanel, SettingsPanel, TimelinePanel } from './Panels';
import './manuscript.css';

type PanelKey = 'goals' | 'timeline' | 'find' | 'insert' | 'pinned' | 'settings';
type SaveStatus = 'saved' | 'saving';

const RAIL: { key: PanelKey; title: string; icon: typeof Target }[] = [
  { key: 'goals', title: 'Goals & insights', icon: Target },
  { key: 'timeline', title: 'Writing timeline', icon: BarChart3 },
  { key: 'find', title: 'Find & replace (Ctrl/Cmd+Shift+F)', icon: Search },
  { key: 'insert', title: 'Insert', icon: Plus },
  { key: 'pinned', title: 'Pinned notes', icon: Pin },
  { key: 'settings', title: 'Editor settings', icon: SettingsIcon },
];

const FONTS = { serif: 'var(--font-serif)', sans: 'var(--font-ui)', mono: 'var(--font-mono)' } as const;

function TopbarContent({ editor, title, status }: { editor: Editor | null; title: string; status: SaveStatus }) {
  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ undo: !!e && e.can().undo(), redo: !!e && e.can().redo() }),
  });
  return (
    <div className="topbar">
      <button className="icon-btn" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!st?.undo} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={16} /></button>
      <button className="icon-btn" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!st?.redo} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={16} /></button>
      <div className="crumbs"><span className="cur">{title}</span></div>
      <div className="grow" />
      <span className="ms-status" aria-live="polite">{status === 'saving' ? 'Saving…' : 'Saved'}</span>
    </div>
  );
}

export default function ManuscriptView() {
  const { bookId = '', chapterId = '' } = useParams();
  const { book, setSidebar, setRightRail, setPanel, setTopbar } = useBook();
  const [settings] = useSettings();
  const [panelKey, setPanelKey] = useState<PanelKey | null>(null);
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [tbVisible, setTbVisible] = useState(true);

  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]);
  const chapter = chapters?.find((c) => c.id === chapterId);
  const chapterNumber = useMemo(() => {
    if (!chapters || !chapter || chapter.kind !== 'chapter' || chapter.matter !== 'body') return undefined;
    const list = chapters.filter((c) => c.matter === 'body' && c.kind === 'chapter').sort((a, b) => a.order - b.order);
    return list.findIndex((c) => c.id === chapter.id) + 1 || undefined;
  }, [chapters, chapter]);

  // ---- editor + autosave ----
  const loadedId = useRef<string | null>(null);
  const dirty = useRef(false);
  const editorRef = useRef<Editor | null>(null);

  const flush = useCallback(async () => {
    const ed = editorRef.current;
    const id = loadedId.current;
    if (!dirty.current || !ed || !id) { setStatus('saved'); return; }
    dirty.current = false;
    try {
      await updateChapter(id, { content: ed.getJSON() });
    } finally {
      if (!dirty.current) setStatus('saved');
    }
  }, []);
  const debouncedFlush = useDebouncedCallback(() => { void flush(); }, 600);

  const extensions = useMemo(() => editorExtensions('Begin writing here…'), []);
  const editor = useEditor({
    extensions,
    content: EMPTY_DOC,
    onUpdate: () => {
      if (!loadedId.current) return;
      dirty.current = true;
      setStatus('saving');
      debouncedFlush();
    },
  });
  editorRef.current = editor;

  // Load chapter content when the chapter id changes (no remount).
  useEffect(() => {
    if (!editor || !chapter || loadedId.current === chapter.id) return;
    void flush(); // persist previous chapter (loadedId still points at it)
    loadedId.current = chapter.id;
    dirty.current = false;
    editor.commands.setContent((chapter.content ?? EMPTY_DOC) as Parameters<Editor['commands']['setContent']>[0], { emitUpdate: false });
    // Reset undo history so undo cannot pull in the previous chapter.
    try {
      editor.view.updateState(EditorState.create({ doc: editor.state.doc, plugins: editor.state.plugins }));
    } catch { /* history reset is best-effort */ }
    setStatus('saved');
  }, [editor, chapter, flush]);

  // Flush on unmount.
  useEffect(() => () => {
    const ed = editorRef.current;
    const id = loadedId.current;
    if (dirty.current && ed && id) {
      dirty.current = false;
      try { void updateChapter(id, { content: ed.getJSON() }); } catch { /* editor destroyed */ }
    }
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && !e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flush().then(() => toast('Saved'));
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setPanelKey('find');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flush]);

  // Focus mode: toolbar hides until the mouse moves.
  useEffect(() => {
    if (!settings.focusMode) { setTbVisible(true); return; }
    setTbVisible(false);
    let t: number | undefined;
    const onMove = () => { setTbVisible(true); window.clearTimeout(t); t = window.setTimeout(() => setTbVisible(false), 2500); };
    window.addEventListener('mousemove', onMove);
    return () => { window.removeEventListener('mousemove', onMove); window.clearTimeout(t); };
  }, [settings.focusMode]);

  // ---- shell slots ----
  useEffect(() => {
    setSidebar(<ManuscriptSidebar bookId={bookId} chapterId={chapterId} dailyGoal={book.dailyGoal} />);
  }, [setSidebar, bookId, chapterId, book.dailyGoal]);

  useEffect(() => {
    setTopbar(<TopbarContent editor={editor} title={book.title} status={status} />);
  }, [setTopbar, editor, book.title, status]);

  useEffect(() => {
    const toggle = (k: PanelKey) => setPanelKey((cur) => (cur === k ? null : k));
    setRightRail(
      <div className="right-rail" role="toolbar" aria-label="Manuscript tools" aria-orientation="vertical">
        {RAIL.map(({ key, title, icon: Icon }) => (
          <button key={key} className={`rail-btn${panelKey === key ? ' active' : ''}`} title={title} aria-label={title} aria-pressed={panelKey === key} onClick={() => toggle(key)}>
            <Icon size={18} />
          </button>
        ))}
        <div className="spacer" />
        <Link className="rail-btn" to={`/book/${bookId}/export`} title="Export" aria-label="Export"><Download size={18} /></Link>
      </div>,
    );
  }, [setRightRail, panelKey, bookId]);

  useEffect(() => {
    const close = () => setPanelKey(null);
    if (!panelKey || !editor) { setPanel(null); return; }
    switch (panelKey) {
      case 'goals': setPanel(<GoalsPanel book={book} onClose={close} />); break;
      case 'timeline': setPanel(<TimelinePanel bookId={bookId} onClose={close} />); break;
      case 'find': setPanel(<FindPanel editor={editor} bookId={bookId} chapterId={chapterId} onClose={close} />); break;
      case 'insert': setPanel(<InsertPanel editor={editor} onClose={close} />); break;
      case 'pinned': setPanel(<PinnedNotesPanel bookId={bookId} onClose={close} />); break;
      case 'settings': setPanel(<SettingsPanel onClose={close} />); break;
    }
  }, [panelKey, editor, book, bookId, chapterId, setPanel]);

  useEffect(() => () => setPanel(null), [setPanel]);

  // ---- render ----
  if (chapters === undefined) return null;
  if (!chapter) return <ChapterMissing bookId={bookId} />;
  if (chapter.kind === 'toc') return <TocPage bookId={bookId} chapter={chapter} chapters={chapters} />;

  return (
    <div className="ms-scroll">
      {editor && <EditorToolbar editor={editor} hidden={settings.focusMode && !tbVisible} />}
      <div className={`ms-page kind-${chapter.kind}`} style={{ maxWidth: settings.editorWidth + 64, fontFamily: FONTS[settings.editorFont], fontSize: settings.editorFontSize }}>
        {chapterNumber !== undefined && <div className="ms-num" aria-hidden="true">{chapterNumber}</div>}
        <InlineEdit key={`t-${chapter.id}`} className="ms-title" value={chapter.title} placeholder="Chapter title"
          onChange={(v) => { void updateChapter(chapter.id, { title: v }); }} />
        <InlineEdit key={`s-${chapter.id}`} className="ms-subtitle" value={chapter.subtitle ?? ''} placeholder="Subtitle (optional)"
          onChange={(v) => { void updateChapter(chapter.id, { subtitle: v || undefined }); }} />
        <div className="ms-editor">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
