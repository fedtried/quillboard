import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { AREAS, useVisualShell } from './VisualNav';

export default function VisualHome() {
  const book = useVisualShell('home', { title: 'Overview' });
  const counts = useLiveQuery(async () => ({
    web: await db.webNodes.where('bookId').equals(book.id).count(),
    story: await db.storyCards.where('bookId').equals(book.id).count(),
    maps: await db.maps.where('bookId').equals(book.id).count(),
    moods: await db.moodBoards.where('bookId').equals(book.id).count(),
  }), [book.id]);
  const unit: Record<string, string> = { web: 'characters placed', story: 'cards', maps: 'maps', moods: 'boards' };
  return (
    <div style={{ maxWidth: 860, margin: '32px auto', padding: '0 24px' }}>
      <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>See your story</h1>
      <p className="muted" style={{ margin: '0 0 24px' }}>Four ways to look at the book instead of reading about it.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {AREAS.map((a) => {
          const Icon = a.icon;
          const n = counts?.[a.key as keyof typeof counts] ?? 0;
          return (
            <Link key={a.key} to={`/book/${book.id}/visual/${a.path}`} className="card" style={{ padding: 20, display: 'block' }}>
              <Icon size={28} style={{ color: 'var(--accent)' }} />
              <div style={{ fontWeight: 600, fontSize: 17, margin: '12px 0 4px' }}>{a.label}</div>
              <div className="muted small">{a.blurb}</div>
              <div className="small faint" style={{ marginTop: 12 }}>{n} {unit[a.key]}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
