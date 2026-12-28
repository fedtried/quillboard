import { useRef, useState } from 'react';
import { Modal } from '../../ui';

const QUICK = ['Main character', 'Villain', 'The city', 'Key scene', 'Magic'];

interface Props { title: string; confirmLabel: string; initial?: string; quick?: boolean; onSubmit: (name: string) => void; onClose: () => void }

export default function NewBoardModal({ title, confirmLabel, initial = '', quick, onSubmit, onClose }: Props) {
  const [name, setName] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const submit = () => { if (name.trim()) onSubmit(name.trim()); };
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={!name.trim()} onClick={submit}>{confirmLabel}</button>
    </>}>
      {quick && (
        <div className="row" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
          {QUICK.map((q) => <button key={q} className={`btn sm${name === q ? ' primary' : ''}`} onClick={() => setName(q)}>{q}</button>)}
          <button className="btn sm" onClick={() => { setName(''); input.current?.focus(); }}>Custom…</button>
        </div>
      )}
      <input ref={input} autoFocus className="input" style={{ width: '100%' }} value={name} placeholder="Board name" aria-label="Board name"
        onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
    </Modal>
  );
}
