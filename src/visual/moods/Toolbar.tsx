import { useState } from 'react';
import { Frame, ImagePlus, LayoutGrid, Palette, StickyNote } from 'lucide-react';
import { Dropdown } from '../../ui';
import { isHex } from './actions';

export type MoodView = 'canvas' | 'gallery';
interface Props { view: MoodView; onView: (v: MoodView) => void; onImages: () => void; onNote: () => void; onColour: (hex: string) => void; onFit: () => void }

function ColourMenu({ onAdd, close }: { onAdd: (hex: string) => void; close: () => void }) {
  const [hex, setHex] = useState('#c9a227');
  const norm = hex.startsWith('#') ? hex : `#${hex}`;
  return (
    <div style={{ padding: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
      <input type="color" value={isHex(norm) ? norm : '#000000'} onChange={(e) => setHex(e.target.value)} aria-label="Pick colour" />
      <input className="input" style={{ width: 90 }} value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Hex colour" />
      <button className="btn sm primary" disabled={!isHex(norm)} onClick={() => { onAdd(norm); close(); }}>Add</button>
    </div>
  );
}

export default function Toolbar({ view, onView, onImages, onNote, onColour, onFit }: Props) {
  return (
    <div className="row" style={{ gap: 6 }}>
      <div className="mood-seg" role="group" aria-label="View">
        <button className={view === 'canvas' ? 'on' : ''} onClick={() => onView('canvas')}>Canvas</button>
        <button className={view === 'gallery' ? 'on' : ''} onClick={() => onView('gallery')}><LayoutGrid size={13} /> Gallery</button>
      </div>
      <button className="btn sm" onClick={onImages} title="Add images"><ImagePlus size={14} /> Add images</button>
      <button className="btn sm" onClick={onNote} title="Add a text note"><StickyNote size={14} /> Add note</button>
      <Dropdown align="right" trigger={(open) => <button className="btn sm" onClick={open} title="Add a colour"><Palette size={14} /> Add colour</button>}>
        {(close) => <ColourMenu onAdd={onColour} close={close} />}
      </Dropdown>
      {view === 'canvas' && <button className="icon-btn" onClick={onFit} title="Fit view" aria-label="Fit view"><Frame size={17} /></button>}
    </div>
  );
}
