import { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Modal, toast } from '../../ui';
import { fileToDataUrl, imageSize } from '../../ui/imageUtils';
import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import type { MapDoc } from '../../data/visualTypes';
import { swatchStyle } from './backgrounds';

const CHOICES: { key: MapDoc['background']; label: string }[] = [
  { key: 'parchment', label: 'Parchment' },
  { key: 'sea', label: 'Sea chart' },
  { key: 'plain', label: 'Plain' },
];

export default function NewMapModal({ bookId, onClose, onCreated }: { bookId: string; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [bg, setBg] = useState<MapDoc['background']>('parchment');
  const [image, setImage] = useState<{ url: string; aspect: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Please choose an image file'); return; }
    setBusy(true);
    try {
      const url = await fileToDataUrl(file, 2400);
      const s = await imageSize(url);
      setImage({ url, aspect: s.w / Math.max(1, s.h) });
    } catch { toast('Could not read that image'); }
    setBusy(false);
  };

  const create = async () => {
    const t = now();
    const doc: MapDoc = {
      id: newId(), bookId, name: name.trim() || 'Untitled map', background: bg,
      aspect: image ? image.aspect : 4 / 3, imageDataUrl: image?.url,
      pins: [], strokes: [], createdAt: t, updatedAt: t,
    };
    setBusy(true);
    try { await db.maps.add(doc); onCreated(doc.id); } catch { toast('Could not create the map'); setBusy(false); }
  };

  return (
    <Modal title="New map" onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={busy} onClick={create}>Create map</button>
    </>}>
      <div className="field">
        <label htmlFor="newmap-name">Name</label>
        <input id="newmap-name" className="input" autoFocus value={name} placeholder="e.g. The Harbour Ward" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !busy && create()} />
      </div>
      <div className="field">
        <label>Background</label>
        <div className="map-swatches" role="radiogroup" aria-label="Background">
          {CHOICES.map((c) => (
            <button key={c.key} type="button" role="radio" aria-checked={!image && bg === c.key} className={`map-swatch${!image && bg === c.key ? ' on' : ''}`} onClick={() => { setBg(c.key); setImage(null); }}>
              <span className="map-swatch-art" style={swatchStyle(c.key)} />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Or use your own picture</label>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        {image ? (
          <div className="map-upload-prev">
            <img src={image.url} alt="Chosen map" />
            <button className="icon-btn" title="Remove image" aria-label="Remove image" onClick={() => setImage(null)}><X size={16} /></button>
          </div>
        ) : (
          <button type="button" className="btn" disabled={busy} onClick={() => fileRef.current?.click()}><ImagePlus size={15} /> Upload a map image</button>
        )}
      </div>
    </Modal>
  );
}
