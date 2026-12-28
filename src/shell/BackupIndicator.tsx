import { useState } from 'react';
import { Check, CloudOff, HardDrive, TriangleAlert } from 'lucide-react';
import { backupStatus, reenableBackup } from '../data/backup';
import { toast } from '../ui';
import { BackupModal, describeStatus } from './BackupModal';
import './backup.css';

export default function BackupIndicator() {
  const s = backupStatus();
  const [open, setOpen] = useState(false);
  const click = async () => {
    if (s.state === 'needs-permission') {
      if (!(await reenableBackup())) toast('Permission was not granted');
      return;
    }
    setOpen(true);
  };
  const icon = s.state === 'saved' ? <Check size={18} />
    : s.state === 'error' ? <TriangleAlert size={18} />
    : s.state === 'off' ? <CloudOff size={18} />
    : <HardDrive size={18} />;
  return (
    <>
      <button className={`rail-btn bk-pill bk-${s.state}`} title={describeStatus(s)} aria-label={describeStatus(s)} onClick={click}>{icon}</button>
      {open && <BackupModal onClose={() => setOpen(false)} />}
    </>
  );
}
