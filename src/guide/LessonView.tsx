// One lesson: the idea, then the exercises that write straight into planning notes.
import { Fragment, useCallback, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Lightbulb, Network, KanbanSquare, Map as MapIcon, Images, StickyNote } from 'lucide-react';
import { toast } from '../ui';
import { useBookNotes } from '../visual/useBookNotes';
import { createNoteFor, preferredBinding, resolveNote } from './binding';
import { useGuideShell } from './GuideNav';
import { AnswerField, BindPicker, BoundField } from './LessonFields';
import { STAGES } from './lessons';
import { ORDERED_LESSONS, useGuideProgress, useLessonProgress } from './useLesson';
import type { GuideExercise, GuideField, NoteKind } from './types';

const TIP_ICON = { web: Network, story: KanbanSquare, maps: MapIcon, moods: Images, planning: StickyNote };
const TIP_PATH = { web: 'visual/web', story: 'visual/story', maps: 'visual/maps', moods: 'visual/moods', planning: 'planning' };

export default function LessonView() {
  const { bookId = '', lessonId = '' } = useParams();
  const nav = useNavigate();
  const idx = ORDERED_LESSONS.findIndex((l) => l.id === lessonId);
  const lesson = idx >= 0 ? ORDERED_LESSONS[idx] : undefined;
  useGuideShell('lesson', lesson?.title ?? 'Not found');
  const notes = useBookNotes(bookId);
  const { rows } = useGuideProgress(bookId);
  const { progress, setBinding, setDone } = useLessonProgress(bookId, lessonId);
  const root = useRef<HTMLDivElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Start each lesson at the top of the page.
  useEffect(() => { root.current?.closest('.content')?.scrollTo({ top: 0 }); }, [lessonId]);

  const pin = useCallback((kind: NoteKind, noteId: string) => {
    if (progressRef.current.bindings[kind] !== noteId) void setBinding(kind, noteId);
  }, [setBinding]);

  if (!lesson) {
    return (
      <div className="empty"><div>
        <h2>That step doesn't exist</h2>
        <p>It may have been renamed.</p>
        <Link className="btn" to={`/book/${bookId}/guide`}>Back to the guide</Link>
      </div></div>
    );
  }

  const base = `/book/${bookId}/guide`;
  const stage = STAGES.find((s) => s.id === lesson.stage);
  const prev = ORDERED_LESSONS[idx - 1];
  const next = ORDERED_LESSONS[idx + 1];
  const resolve = (kind: NoteKind) => resolveNote(kind, notes, progress.bindings[kind], preferredBinding(kind, rows));

  const create = async (kind: NoteKind) => {
    const n = await createNoteFor(bookId, kind);
    await setBinding(kind, n.id);
    toast(`Created a ${kind} note`);
  };

  const renderField = (f: GuideField) => {
    if (!f.bind) return <AnswerField key={`${lesson.id}-${f.id}`} bookId={bookId} lessonId={lesson.id} field={f} current={progress.answers[f.id] ?? ''} />;
    const note = resolve(f.bind.kind)?.note;
    if (!note) return null;
    const kind = f.bind.kind;
    return <BoundField key={`${note.id}-${f.id}`} bookId={bookId} lessonId={lesson.id} field={f} note={note} onSaved={() => pin(kind, note.id)} />;
  };

  const renderExercise = (ex: GuideExercise) => {
    let lastKind: NoteKind | null = null;
    return (
      <section key={ex.id} className="card guide-exercise" aria-label={ex.title}>
        <h3>{ex.title}</h3>
        {ex.intro && <p className="muted">{ex.intro}</p>}
        {ex.fields.map((f) => {
          const kind = f.bind?.kind ?? null;
          const showPicker = kind !== null && kind !== lastKind;
          lastKind = kind;
          return (
            <Fragment key={f.id}>
              {showPicker && kind && (
                <BindPicker kind={kind} notes={notes} current={resolve(kind)} onPick={(id) => void setBinding(kind, id)} onCreate={() => void create(kind)} />
              )}
              {renderField(f)}
            </Fragment>
          );
        })}
      </section>
    );
  };

  const toggleDone = async () => {
    const v = !progress.done;
    await setDone(v);
    if (v) toast(next ? 'Nice. One step done.' : 'That was the last step!');
  };

  const TipIcon = lesson.appTip ? TIP_ICON[lesson.appTip.to] : null;

  return (
    <div className="guide-page guide-lesson" ref={root}>
      <header className="guide-lesson-head">
        <div className="guide-eyebrow">{stage?.title} · step {idx + 1} of {ORDERED_LESSONS.length}</div>
        <h1>{lesson.title}</h1>
        <div className="muted">About {lesson.minutes} min</div>
      </header>

      <section className="guide-prose">
        <h2>The idea</h2>
        {lesson.idea.map((p, i) => <p key={i}>{p}</p>)}
      </section>

      {lesson.keyPoints.length > 0 && (
        <section className="guide-prose">
          <h2>In short</h2>
          <ul>{lesson.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
        </section>
      )}

      {lesson.example && (
        <aside className="guide-callout">
          <div className="guide-callout-title"><Lightbulb size={15} /> For example</div>
          <p>{lesson.example}</p>
        </aside>
      )}

      {lesson.pitfalls && lesson.pitfalls.length > 0 && (
        <section className="guide-prose">
          <h2>Watch out for</h2>
          <ul>{lesson.pitfalls.map((k, i) => <li key={i}>{k}</li>)}</ul>
        </section>
      )}

      {lesson.sources.length > 0 && (
        <section className="guide-prose guide-sources">
          <h2>From the lectures</h2>
          <ul>
            {lesson.sources.map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.lecture}{s.year ? ` (${s.year})` : ''} <ExternalLink size={12} /></a></li>
            ))}
          </ul>
        </section>
      )}

      {lesson.exercises.length > 0 && (
        <section className="guide-turn">
          <h2>Your turn</h2>
          <p className="muted">Take your time, rough answers are fine. Everything saves as you type, and leaving a box blank is okay.</p>
          {lesson.exercises.map(renderExercise)}
        </section>
      )}

      {lesson.appTip && TipIcon && (
        <Link className="card guide-tip" to={`/book/${bookId}/${TIP_PATH[lesson.appTip.to]}`}>
          <TipIcon size={18} /><span className="grow"><strong>Handy tool:</strong> {lesson.appTip.label}</span><ArrowRight size={16} />
        </Link>
      )}

      <footer className="guide-foot">
        <button className={`btn${progress.done ? '' : ' primary'}`} onClick={() => void toggleDone()} aria-pressed={progress.done}>
          <Check size={15} /> {progress.done ? 'Done. Undo?' : 'Mark as done'}
        </button>
        {progress.done && next && (
          <button className="btn primary" onClick={() => nav(`${base}/${next.id}`)}>Next step: {next.title} <ArrowRight size={15} /></button>
        )}
        <div className="grow" />
        {prev && <Link className="btn ghost" to={`${base}/${prev.id}`}><ArrowLeft size={15} /> Previous</Link>}
        {next && !progress.done && <Link className="btn ghost" to={`${base}/${next.id}`}>Next <ArrowRight size={15} /></Link>}
      </footer>
    </div>
  );
}
