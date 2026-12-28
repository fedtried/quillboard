import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { saveAs } from 'file-saver';
import { BookOpen, FileText, FileType2, FileCode2, DatabaseBackup, Download } from 'lucide-react';
import { useBook } from '../shell/BookContext';
import { db } from '../data/db';
import { toast } from '../ui';
import { DEFAULT_OPTIONS, assembleBook, slug, sortChapters, type ExportOptions } from './assemble';
import { buildPrintHtml, openPrintPreview } from './printExport';
import { exportEpub } from './epub';
import { exportDocx } from './docxExport';
import { exportMarkdown, exportBackupJson } from './markdownExport';
import './export.css';

type Format = 'epub' | 'pdf' | 'docx' | 'md' | 'json';

const FORMATS: { id: Format; title: string; desc: string; icon: any; label: string }[] = [
  { id: 'epub', title: 'EPUB', desc: 'Kindle, Apple Books, Kobo', icon: BookOpen, label: 'Export EPUB' },
  { id: 'pdf', title: 'PDF', desc: 'Opens a print preview you can save as PDF', icon: FileText, label: 'Open print preview' },
  { id: 'docx', title: 'DOCX', desc: 'Word / Google Docs', icon: FileType2, label: 'Export DOCX' },
  { id: 'md', title: 'Markdown', desc: 'One plain-text .md file', icon: FileCode2, label: 'Export Markdown' },
  { id: 'json', title: 'Backup JSON', desc: 'Full book data for re-import', icon: DatabaseBackup, label: 'Download backup' },
];

const TEMPLATES: { id: ExportOptions['template']; name: string; font: string }[] = [
  { id: 'classic', name: 'Classic', font: 'classic' },
  { id: 'modern', name: 'Modern', font: 'modern' },
  { id: 'romance', name: 'Romance', font: 'romance' },
];

const TRIM_FACTOR: Record<ExportOptions['trimSize'], number> = { '5x8': 0.72, '5.5x8.5': 0.85, '6x9': 1, a5: 0.82 };

export default function ExportView() {
  const { book, setSidebar, setTopbar, setRightRail, setPanel } = useBook();
  const [format, setFormat] = useState<Format>('epub');
  const [opts, setOpts] = useState<ExportOptions>(DEFAULT_OPTIONS);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ExportOptions>(k: K, v: ExportOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));

  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(book.id).filter((c) => !c.trashedAt).toArray(), [book.id]);

  useEffect(() => {
    setSidebar(
      <div className="export-side">
        <h3>Export</h3>
        <ul>
          <li>Title page</li>
          <li>Front matter</li>
          <li>Table of contents</li>
          <li>Chapters</li>
          <li>Back matter</li>
        </ul>
      </div>,
    );
    setTopbar(<div className="topbar"><div className="crumbs"><span>{book.title || 'Untitled'}</span><span> › </span><span>Export</span></div></div>);
    setRightRail(null);
    setPanel(null);
  }, [book.title, setSidebar, setTopbar, setRightRail, setPanel]);

  const sorted = useMemo(() => sortChapters(chapters ?? []), [chapters]);
  const stats = useMemo(() => {
    const words = sorted.body.reduce((n, c) => n + (c.wordCount || 0), 0);
    const pages = Math.max(0, Math.ceil(words / (275 * TRIM_FACTOR[opts.trimSize])));
    return { chapters: sorted.body.length, words, pages };
  }, [sorted, opts.trimSize]);

  // Debounced preview
  const [srcDoc, setSrcDoc] = useState('');
  useEffect(() => {
    if (!chapters) return;
    const t = setTimeout(() => setSrcDoc(buildPrintHtml(book, chapters, opts, { previewOnly: true })), 200);
    return () => clearTimeout(t);
  }, [book, chapters, opts]);

  const current = FORMATS.find((f) => f.id === format)!;

  async function run() {
    if (!chapters) return;
    const base = slug(book.title);
    setBusy(true);
    try {
      if (format === 'pdf') openPrintPreview(book, chapters, opts);
      else {
        let blob: Blob, ext: string;
        if (format === 'epub') { blob = await exportEpub(book, chapters, opts); ext = 'epub'; }
        else if (format === 'docx') { blob = await exportDocx(book, chapters, opts); ext = 'docx'; }
        else if (format === 'md') { blob = exportMarkdown(book, chapters, opts); ext = 'md'; }
        else { blob = await exportBackupJson(book.id); ext = 'json'; }
        saveAs(blob, `${base}${format === 'json' ? '-backup' : ''}.${ext}`);
      }
      toast('Exported');
    } catch (e) {
      console.error(e);
      toast('Export failed');
    } finally {
      setBusy(false);
    }
  }

  void assembleBook;
  const showStyle = format !== 'json' && format !== 'md';

  return (
    <div className="export-wrap">
      <div className="card export-form">
        <div className="group">
          <label className="lbl">Format</label>
          <div className="fmt-grid">
            {FORMATS.map((f) => (
              <button key={f.id} type="button" className={'fmt-card' + (format === f.id ? ' on' : '')} onClick={() => setFormat(f.id)} aria-pressed={format === f.id}>
                <f.icon size={18} />
                <div><div className="t">{f.title}</div><div className="d">{f.desc}</div></div>
              </button>
            ))}
          </div>
        </div>

        {format !== 'json' && (
          <>
            {showStyle && (
              <div className="group">
                <label className="lbl">Template</label>
                <div className="tpl-grid">
                  {TEMPLATES.map((t) => (
                    <button key={t.id} type="button" className={'tpl-card' + (opts.template === t.id ? ' on' : '')} onClick={() => set('template', t.id)}>
                      <div className={'tpl-sw ' + t.font}>
                        <div className="n">Chapter 1</div>
                        <div className="h">Title</div>
                        <div className="l" /><div className="l" /><div className="l" style={{ width: '60%' }} />
                      </div>
                      <div className="nm">{t.name}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="two-col">
              {format === 'pdf' && (
                <div className="group">
                  <label className="lbl">Trim size</label>
                  <select value={opts.trimSize} onChange={(e) => set('trimSize', e.target.value as ExportOptions['trimSize'])}>
                    <option value="5x8">5 × 8 in</option>
                    <option value="5.5x8.5">5.5 × 8.5 in</option>
                    <option value="6x9">6 × 9 in</option>
                    <option value="a5">A5</option>
                  </select>
                </div>
              )}
              <div className="group">
                <label className="lbl">Chapter numbering</label>
                <select value={opts.chapterNumbering} onChange={(e) => set('chapterNumbering', e.target.value as ExportOptions['chapterNumbering'])}>
                  <option value="number">Chapter 1</option>
                  <option value="word">Chapter One</option>
                  <option value="none">None</option>
                </select>
              </div>
              {showStyle && (
                <div className="group">
                  <label className="lbl">Scene breaks</label>
                  <select value={opts.sceneBreakStyle} onChange={(e) => set('sceneBreakStyle', e.target.value as ExportOptions['sceneBreakStyle'])}>
                    <option value="asterisks">* * *</option>
                    <option value="ornament">❦ Ornament</option>
                    <option value="blank">Blank space</option>
                  </select>
                </div>
              )}
            </div>

            <div className="group">
              <label className="lbl">Include</label>
              <div className="toggles">
                <label><input type="checkbox" checked={opts.includeFront} onChange={(e) => set('includeFront', e.target.checked)} /> Front matter</label>
                <label><input type="checkbox" checked={opts.includeBack} onChange={(e) => set('includeBack', e.target.checked)} /> Back matter</label>
                <label><input type="checkbox" checked={opts.includeToc} onChange={(e) => set('includeToc', e.target.checked)} /> Table of contents</label>
                {showStyle && <label><input type="checkbox" checked={opts.dropCaps} onChange={(e) => set('dropCaps', e.target.checked)} /> Drop caps</label>}
              </div>
            </div>

            {showStyle && format !== 'docx' && (
              <div className="group">
                <label className="lbl">Base font size: {opts.fontSize}pt</label>
                <input type="range" min={9} max={14} step={0.5} value={opts.fontSize} onChange={(e) => set('fontSize', Number(e.target.value))} />
              </div>
            )}
          </>
        )}

        <button className="btn primary export-go" onClick={run} disabled={busy || !chapters}>
          {busy ? <span className="spin" /> : <Download size={16} />}
          {busy ? 'Generating…' : current.label}
        </button>
      </div>

      <div className="preview-pane">
        <h2>Preview</h2>
        {chapters && stats.chapters === 0 && <div className="export-notice">This book has no body chapters yet. Add some in the manuscript to see them here.</div>}
        <ScaledPreview srcDoc={srcDoc} />
        <div className="preview-stats">
          <span><b>{stats.chapters}</b> chapters</span>
          <span><b>{stats.words.toLocaleString()}</b> words</span>
          <span>~<b>{stats.pages}</b> pages</span>
        </div>
        <div className="muted small">Preview shows the first chapter. Pagination in print may differ.</div>
      </div>
    </div>
  );
}

/** The book is typeset at a fixed page width (~6in + margins). Render the iframe at that width
 *  and scale it down to fit the preview column so the page is always fully visible. */
function ScaledPreview({ srcDoc }: { srcDoc: string }) {
  const PAGE_W = 6 * 96 + 2 * 0.8 * 96 + 48; // body width + padding + a little grey gutter
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / PAGE_W)));
    ro.observe(el);
    setScale(Math.min(1, el.clientWidth / PAGE_W));
    return () => ro.disconnect();
  }, [PAGE_W]);
  return (
    <div ref={wrapRef} className="preview-frame" style={{ overflow: 'hidden', position: 'relative' }}>
      <iframe
        title="Export preview"
        srcDoc={srcDoc}
        sandbox=""
        style={{ position: 'absolute', top: 0, left: 0, width: PAGE_W, height: `${100 / scale}%`, border: 0, transform: `scale(${scale})`, transformOrigin: 'top left', background: '#8a8d94' }}
      />
    </div>
  );
}
