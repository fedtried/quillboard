import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HardDrive } from 'lucide-react';
import { Modal, toast } from '../ui';
import { importBackup } from '../data/repo';
import {
  backupAllBooks, backupStatus, chooseBackupFolder, forgetBackupFolder, isFsAccessSupported,
  reenableBackup, restoreFromBackupFolder, type BackupStatus, type FoundBackup,
} from '../data/backup';
import './backup.css';

export function formatSavedAt(ts?: number): string {
  if (!ts) return 'never';
  const d = new Date(ts);
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `today at ${time}` : `${d.toLocaleDateString()} ${time}`;
}

export function describeStatus(s: BackupStatus): string {
  switch (s.state) {
    case 'off': return 'Backups are off';
    case 'idle': return `Backing up to “${s.folderName}”`;
    case 'saving': return 'Saving backup…';
    case 'saved': return `Backed up to “${s.folderName}” ${formatSavedAt(s.lastSavedAt)}`;
    case 'needs-permission': return `Backups paused: allow access to “${s.folderName}”`;
    case 'error': return s.error ?? 'Backup failed';
  }
}

export function BackupModal({ onClose }: { onClose: () => void }) {
  const s = backupStatus();
  const nav = useNavigate();
  const supported = isFsAccessSupported();
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<FoundBackup[] | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast((e as Error).message || 'Something went wrong'); } finally { setBusy(false); }
  };
  const hasFolder = s.state !== 'off';

  return (
    <Modal title="Backups" onClose={onClose} footer={<button className="btn" onClick={onClose}>Done</button>}>
      <div className="bk">
        <p>Quillboard keeps your books in this browser. Pick a folder (ideally inside iCloud Drive or Dropbox) and every change is copied there automatically, as a restorable file plus readable Markdown.</p>
        {!supported && (
          <div className="bk-notice">Safari and Firefox can't write to folders. Open Quillboard in Chrome or Edge to use automatic backups, or use “Export backup” on each book as a manual fallback.</div>
        )}
        {supported && (
          <>
            <div className={`bk-status bk-${s.state}`}>
              <HardDrive size={16} />
              <div>
                <div>{describeStatus(s)}</div>
                {s.state === 'error' && s.error && <div className="muted small">Fix the problem or choose a folder again.</div>}
              </div>
            </div>
            <div className="bk-actions">
              <button className="btn primary" disabled={busy} onClick={() => run(async () => { await chooseBackupFolder(); })}>{hasFolder ? 'Change folder…' : 'Choose folder…'}</button>
              {s.state === 'needs-permission' && <button className="btn" disabled={busy} onClick={() => run(async () => { if (!(await reenableBackup())) toast('Permission was not granted'); })}>Re-enable backups</button>}
              {hasFolder && s.state !== 'needs-permission' && (
                <button className="btn" disabled={busy} onClick={() => run(async () => { const n = await backupAllBooks(); toast(`Backed up ${n} book${n === 1 ? '' : 's'}`); })}>Back up all books now</button>
              )}
              {hasFolder && <button className="btn" disabled={busy} onClick={() => run(async () => { setFound(await restoreFromBackupFolder()); })}>Restore from folder…</button>}
              {hasFolder && <button className="btn danger" disabled={busy} onClick={() => run(async () => { await forgetBackupFolder(); setFound(null); toast('Backups stopped. Files already in the folder were left untouched.'); })}>Stop backing up</button>}
            </div>
            {found && (
              <div className="bk-list">
                {found.length === 0 && <div className="muted">No books found in this folder.</div>}
                {found.map((f) => (
                  <div key={f.folderName} className="bk-row">
                    <div style={{ minWidth: 0 }}>
                      <div className="bk-title">{f.title}</div>
                      <div className="muted small">{f.author || 'Unknown author'} · {f.chapterCount} chapters · {f.wordCount.toLocaleString()} words · saved {formatSavedAt(f.updatedAt)}</div>
                    </div>
                    <button className="btn sm" disabled={busy} onClick={() => run(async () => {
                      const id = await importBackup(f.json);
                      toast('Imported as a new book');
                      onClose();
                      nav(`/book/${id}`);
                    })}>Import</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

/** Compact section for the editor settings panel. */
export function BackupSection() {
  const s = backupStatus();
  const [open, setOpen] = useState(false);
  return (
    <div className="field">
      <label>Backups</label>
      <div className={`bk-status bk-${s.state}`}><HardDrive size={16} /><div>{describeStatus(s)}</div></div>
      <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setOpen(true)}>Manage backups…</button>
      {open && <BackupModal onClose={() => setOpen(false)} />}
    </div>
  );
}
