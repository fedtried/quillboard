import { useSyncExternalStore, type ReactNode } from 'react';
import { flushBackups } from '../data/backup';
import { desktop } from './desktop';

// Two windows editing the same chapter would overwrite each other, so only one window is active at a time.
const LOCK = 'quillboard-window';
type State = 'checking' | 'active' | 'blocked';
let state: State = navigator.locks ? 'checking' : 'active';
const listeners = new Set<() => void>();
const set = (s: State) => { state = s; listeners.forEach((l) => l()); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquire(steal: boolean, retry = true): Promise<void> {
  try {
    const got = await navigator.locks.request(LOCK, steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
      if (!lock) return false;
      // After taking over, give the other window a moment to save what was being typed.
      if (steal) { set('checking'); await wait(900); }
      set('active');
      return new Promise<boolean>(() => undefined); // held until this window closes
    });
    if (got === false) {
      if (retry) { await wait(400); return acquire(false, false); }
      set('blocked');
    }
  } catch {
    set('blocked'); // another window took over
  }
}
if (navigator.locks) void acquire(false);

// When the desktop app closes, take the screen down first: every editor saves its last words as it goes.
desktop?.onClosing(async () => { set('checking'); await wait(700); flushBackups(); await wait(500); });

export default function SingleWindow({ children }: { children: ReactNode }) {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
  if (s === 'active') return children;
  if (s === 'checking') return null;
  return (
    <div className="empty">
      <div>
        <h2>Quillboard is open in another window</h2>
        <p>Your writing is saved. Only one window works at a time, so they can't overwrite each other.</p>
        <button className="btn primary" onClick={() => void acquire(true)}>Use this window instead</button>
      </div>
    </div>
  );
}
