import { createContext, useContext, type ReactNode } from 'react';
import type { Book } from '../data/types';

/** Shell slot setters: a view calls these to populate the sidebar / right rail / side panel. */
export interface ShellSlots {
  setSidebar: (node: ReactNode) => void;
  setRightRail: (node: ReactNode) => void;
  setPanel: (node: ReactNode) => void;
  setTopbar: (node: ReactNode) => void;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
}

export interface BookCtx extends ShellSlots {
  book: Book;
}

export const BookContext = createContext<BookCtx | null>(null);
export function useBook(): BookCtx {
  const ctx = useContext(BookContext);
  if (!ctx) throw new Error('useBook must be used inside BookLayout');
  return ctx;
}
