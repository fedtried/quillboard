import { useEffect, useState } from 'react';
import { db } from '../data/db';
import { exportBackup } from '../data/repo';
import { Modal } from '../ui';

interface Version { version: string; commit: string; installed: string }
interface Check { available: boolean; changes: string[] }

async function api<T>(path: string, method: 'GET' | 'POST' = 'POST', body?: string): Promise<T> {
  const r = await fetch(`/api/${path}`, { method, body, headers: { 'X-Quillboard': '1' } });
  if (!r.headers.get('content-type')?.includes('application/json')) throw new Error('Updates only work in the desktop app.');
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data as T;
}

/** The installed version, or null when running from source (where there is nothing to update). */
export function useInstalledVersion(): Version | null {
  const [v, setV] = useState<Version | null>(null);
  useEffect(() => { api<Version>('version', 'GET').then(setV).catch(() => undefined); }, []);
  return v;
}

/** Copy every book to disk. Updating stops if any copy fails. */
async function saveCopies(): Promise<void> {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const batch = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
  for (const id of await db.books.toCollection().primaryKeys()) {
    const body = JSON.stringify(await exportBackup(id));
    const { saved } = await api<{ saved: number }>(`copy/${batch}/${id}`, 'POST', body);
    if (saved !== new Blob([body]).size) throw new Error("A safety copy of your books couldn't be saved, so nothing was updated.");
  }
}

export default function UpdateModal({ current, onClose }: { current: Version; onClose: () => void }) {
  const [step, setStep] = useState<'checking' | 'ready' | 'saving' | 'installing' | 'done'>('checking');
  const [found, setFound] = useState<Check | null>(null);
  const [error, setError] = useState('');
  const busy = step === 'saving' || step === 'installing' || step === 'done';

  useEffect(() => {
    let live = true;
    api<Check>('check').then((c) => { if (live) { setFound(c); setStep('ready'); } }).catch((e: Error) => { if (live) { setError(e.message); setStep('ready'); } });
    return () => { live = false; };
  }, []);

  const update = async () => {
    setError('');
    try {
      setStep('saving');
      await saveCopies();
      setStep('installing');
      const { updated } = await api<{ updated: boolean }>('update');
      if (updated) {
        setStep('done');
        // The server restarts on the new version. Wait until it answers, then load it.
        await new Promise((r) => setTimeout(r, 1500));
        for (let i = 0; i < 40; i++) {
          if (await api<Version>('version', 'GET').then(() => true, () => false)) break;
          await new Promise((r) => setTimeout(r, 500));
        }
      }
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The update failed. Nothing was changed.');
      setStep('ready');
    }
  };

  return (
    <Modal title="Updates" onClose={() => { if (!busy) onClose(); }} footer={<>
      <button className="btn" disabled={busy} onClick={onClose}>Close</button>
      {found?.available && <button className="btn primary" disabled={busy} onClick={() => void update()}>{busy ? 'Updating…' : 'Update now'}</button>}
    </>}>
      <p className="muted" style={{ marginTop: 0 }}>You have version {current.version}, installed {new Date(current.installed).toLocaleDateString()}.</p>
      <div aria-live="polite">
        {step === 'checking' && <p>Checking for a new version…</p>}
        {step === 'saving' && <p>Saving a copy of your books first…</p>}
        {step === 'installing' && <p>Installing. This takes about a minute, so leave this window open.</p>}
        {step === 'done' && <p>Done. Opening the new version…</p>}
        {step === 'ready' && found && !found.available && !error && <p>You're up to date.</p>}
        {step === 'ready' && found?.available && <>
          <p><b>There's a new version.</b></p>
          <ul>{found.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
          <p>Your books stay where they are. A copy of each one is saved before anything changes.</p>
        </>}
        {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
      </div>
    </Modal>
  );
}
