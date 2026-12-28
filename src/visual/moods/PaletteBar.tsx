import { Plus } from 'lucide-react';
import { toast } from '../../ui';

export default function PaletteBar({ colors, onAdd }: { colors: string[]; onAdd: (hex: string) => void }) {
  if (!colors.length) return null;
  const copy = async (hex: string) => {
    try { await navigator.clipboard.writeText(hex); toast(`Copied ${hex}`); } catch { toast(hex); }
  };
  return (
    <div className="mood-palette" aria-label="Board palette">
      <span className="faint">Palette</span>
      {colors.map((c) => (
        <span key={c} className="mood-sw" style={{ background: c }}>
          <button className="mood-sw-main" title={`${c.toUpperCase()} – click to copy`} aria-label={`Copy ${c}`} onClick={() => copy(c)} />
          <button className="mood-sw-add" title="Add as colour card" aria-label={`Add ${c} as a colour card`} onClick={() => onAdd(c)}><Plus size={11} /></button>
          <span className="mood-sw-hex">{c.toUpperCase()}</span>
        </span>
      ))}
    </div>
  );
}
