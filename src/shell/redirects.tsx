import { Navigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { addChapter, createBoard } from '../data/repo';
import { useEffect } from 'react';

export function FirstChapterRedirect() {
  const { bookId = '' } = useParams();
  const chapters = useLiveQuery(() => db.chapters.where('bookId').equals(bookId).filter((c) => !c.trashedAt).toArray(), [bookId]);
  useEffect(() => { if (chapters && chapters.length === 0) addChapter(bookId, 'chapter', 'body'); }, [chapters, bookId]);
  if (!chapters) return null;
  const body = chapters.filter((c) => c.matter === 'body').sort((a, b) => a.order - b.order);
  const first = body[0] ?? chapters.sort((a, b) => a.order - b.order)[0];
  return first ? <Navigate to={`/book/${bookId}/chapter/${first.id}`} replace /> : null;
}

export function FirstBoardRedirect() {
  const { bookId = '' } = useParams();
  const boards = useLiveQuery(() => db.boards.where('bookId').equals(bookId).filter((b) => !b.trashedAt).sortBy('order'), [bookId]);
  useEffect(() => { if (boards && boards.length === 0) createBoard(bookId, 'Planning'); }, [boards, bookId]);
  if (!boards || !boards[0]) return null;
  const last = localStorage.getItem(`qb-last-board-${bookId}`);
  const target = boards.find((b) => b.id === last) ?? boards[0];
  return <Navigate to={`/book/${bookId}/board/${target.id}`} replace />;
}
