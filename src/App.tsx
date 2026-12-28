import { Routes, Route, Navigate } from 'react-router-dom';
import { useSettings, useApplyTheme } from './shell/useSettings';
import { AskHost, ToastHost } from './ui';
import Bookshelf from './bookshelf/Bookshelf';
import BookLayout from './shell/BookLayout';
import ManuscriptView from './manuscript/ManuscriptView';
import PlanningView from './planning/PlanningView';
import ExportView from './export/ExportView';
import TrashView from './shell/TrashView';
import VisualHome from './visual/VisualHome';
import RelationshipWeb from './visual/web/RelationshipWeb';
import StoryBoard from './visual/story/StoryBoard';
import MapsView from './visual/maps/MapsView';
import MoodBoards from './visual/moods/MoodBoards';
import GuideHome from './guide/GuideHome';
import LessonView from './guide/LessonView';
import StorySnapshot from './guide/StorySnapshot';
import { FirstChapterRedirect, FirstBoardRedirect } from './shell/redirects';

export default function App() {
  const [settings] = useSettings();
  useApplyTheme(settings.theme);
  return (
    <>
      <Routes>
        <Route path="/" element={<Bookshelf />} />
        <Route path="/book/:bookId" element={<BookLayout />}>
          <Route index element={<FirstChapterRedirect />} />
          <Route path="chapter/:chapterId" element={<ManuscriptView />} />
          <Route path="planning" element={<FirstBoardRedirect />} />
          <Route path="board/:boardId" element={<PlanningView />} />
          <Route path="board/:boardId/folder/:folderId" element={<PlanningView />} />
          <Route path="board/:boardId/note/:noteId" element={<PlanningView />} />
          <Route path="visual" element={<VisualHome />} />
          <Route path="visual/web" element={<RelationshipWeb />} />
          <Route path="visual/story" element={<StoryBoard />} />
          <Route path="visual/maps" element={<MapsView />} />
          <Route path="visual/maps/:mapId" element={<MapsView />} />
          <Route path="visual/moods" element={<MoodBoards />} />
          <Route path="visual/moods/:moodId" element={<MoodBoards />} />
          <Route path="guide" element={<GuideHome />} />
          <Route path="guide/snapshot" element={<StorySnapshot />} />
          <Route path="guide/:lessonId" element={<LessonView />} />
          <Route path="export" element={<ExportView />} />
          <Route path="trash" element={<TrashView />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastHost />
      <AskHost />
    </>
  );
}
