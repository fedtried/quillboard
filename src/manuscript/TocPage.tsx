import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Chapter } from '../data/types';
import { CHAPTER_KIND_LABELS, updateChapter } from '../data/repo';
import { InlineEdit } from '../ui';
import { DEFAULT_WPM, READING_SPEEDS, formatReadingTime } from './readingTime';

/** The Table of Contents page. It writes itself from the book's chapters, so there is nothing to type.
 *  It lists the same entries the export puts in the contents: body chapters, then back matter. */
export default function TocPage({ bookId, chapter, chapters }: { bookId: string; chapter: Chapter; chapters: Chapter[] }) {
  const live = chapters.filter((c) => !c.trashedAt);
  const sorted = (m: Chapter['matter']) => live.filter((c) => c.matter === m).sort((a, b) => a.order - b.order);
  let n = 0;
  const entries = [...sorted('body'), ...sorted('back')].map((c) => ({
    c,
    number: c.matter === 'body' && c.kind === 'chapter' ? ++n : undefined,
    title: c.title?.trim() || CHAPTER_KIND_LABELS[c.kind],
  }));
  const words = entries.reduce((s, e) => s + (e.c.wordCount || 0), 0);
  // Reading speed is a personal choice; remember it between visits.
  const [wpm, setWpm] = useState(() => { try { const v = Number(localStorage.getItem('qb-wpm')); return READING_SPEEDS.some((r) => r.wpm === v) ? v : DEFAULT_WPM; } catch { return DEFAULT_WPM; } });
  const pickSpeed = (v: number) => { setWpm(v); try { localStorage.setItem('qb-wpm', String(v)); } catch { /* ignore */ } };

  return (
    <div className="ms-scroll">
      <div className="ms-page toc-page">
        <InlineEdit key={`t-${chapter.id}`} className="ms-title" value={chapter.title} placeholder="Contents"
          onChange={(v) => { void updateChapter(chapter.id, { title: v }); }} />
        <p className="toc-note">Built automatically from your chapters. Rename or reorder them in the sidebar and this page updates itself, and so does the exported book.</p>
        {entries.length === 0 ? (
          <p className="toc-empty">No chapters yet. Add one from the sidebar and it will appear here.</p>
        ) : (
          <ol className="toc-list">
            {entries.map(({ c, number, title }) => (
              <li key={c.id}>
                <Link to={`/book/${bookId}/chapter/${c.id}`} className="toc-row">
                  <span className="toc-num">{number !== undefined && !/^chapter\s+\d+$/i.test(title) ? number : ''}</span>
                  <span className="toc-title">{title}</span>
                  <span className="toc-dots" aria-hidden="true" />
                  <span className="toc-words">{c.wordCount ? `${c.wordCount.toLocaleString()} words` : 'empty'}</span>
                  <span className="toc-time">{c.wordCount ? formatReadingTime(c.wordCount, wpm) : ''}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        {entries.length > 0 && (
          <div className="toc-total">
            <div className="toc-total-main">
              <span>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span>
              <span>{words.toLocaleString()} words</span>
              <strong>{formatReadingTime(words, wpm)} to read</strong>
            </div>
            <label className="toc-speed">
              Reading speed{' '}
              <select value={wpm} onChange={(e) => pickSpeed(Number(e.target.value))} aria-label="Reading speed">
                {READING_SPEEDS.map((r) => <option key={r.wpm} value={r.wpm}>{r.label} ({r.wpm} words a minute)</option>)}
              </select>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
