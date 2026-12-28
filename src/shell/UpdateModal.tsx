import { useEffect, useState } from 'react';
import { db } from '../data/db';
import { exportBackup } from '../data/repo';
import { Modal } from '../ui';
import { desktop, type UpdateCheck, type Version } from './desktop';


/** The installed version, or null when running from source (where there is nothing to update). */
export function useInstalledVersion(): Version | null {
  const [v, setV] = useState<Version | null>(null);
  useEffect(() => { desktop?.version().then(setV).catch(() => undefined); }, []);
  return v;
}

/** Copy every book to disk. Updating stops if any copy fails. */
async function saveCopies(): Promise<void> {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const batch = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
  for (const id of await db.books.toCollection().primaryKeys()) {
    const body = JSON.stringify(await exportBackup(id));
    const { saved } = await desktop!.saveCopy(batch, id, body);
    if (saved !== new Blob([body]).size) throw new Error("A safety copy of your books couldn't be saved, so nothing was updated.");
  }
}

export default function UpdateModal({ current, onClose }: { current: Version; onClose: () => void }) {
  const [step, setStep] = useState<'checking' | 'ready' | 'saving' | 'installing' | 'done'>('checking');
  const [found, setFound] = useState<UpdateCheck | null>(null);
  const [error, setError] = useState('');
  const busy = step === 'saving' || step === 'installing' || step === 'done';

  useEffect(() => {
    let live = true;
    desktop!.check().then((c) => { if (live) { setFound(c); setStep('ready'); } }).catch((e: Error) => { if (live) { setError(e.message); setStep('ready'); } });
    return () => { live = false; };
  }, []);

  const update = async () => {
    setError('');
    try {
      setStep('saving');
      await saveCopies();
      setStep('installing');
      const { updated } = await desktop!.update();
      if (updated) {
        setStep('done');
        await new Promise((r) => setTimeout(r, 700));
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
      <p className="muted" style={{ marginTop: 0 }}>You have version {current.version}, built on {new Date(current.built).toLocaleDateString()}.</p>
      <div aria-live="polite">
        {step === 'checking' && <p>Checking for a new version…</p>}
        {step === 'saving' && <p>Saving a copy of your books first…</p>}
        {step === 'installing' && <p>Installing. This can take a minute, so leave this window open.</p>}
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
