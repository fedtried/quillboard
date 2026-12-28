import { MousePointer2, MapPin, Pen, Eraser, Undo2, Trash2, Maximize, ZoomIn, ZoomOut } from 'lucide-react';
import { MAP_COLORS, PEN_WIDTHS, type MapTool } from './mapIcons';

const TOOLS: { key: MapTool; label: string; icon: typeof Pen }[] = [
  { key: 'select', label: 'Select / Hand (hold Space to pan)', icon: MousePointer2 },
  { key: 'pin', label: 'Pin: click the map to drop a place', icon: MapPin },
  { key: 'pen', label: 'Pen', icon: Pen },
  { key: 'eraser', label: 'Eraser (removes strokes)', icon: Eraser },
];

interface Props {
  tool: MapTool; onTool: (t: MapTool) => void;
  color: string; onColor: (c: string) => void;
  width: number; onWidth: (w: number) => void;
  canUndo: boolean; onUndo: () => void; onClear: () => void;
  onFit: () => void; onZoom: (factor: number) => void; zoom: number;
}

export default function MapToolbar(p: Props) {
  const drawing = p.tool === 'pen';
  return (
    <div className="map-toolbar" onPointerDown={(e) => e.stopPropagation()}>
      <div className="map-tb-group">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          return <button key={t.key} className={`icon-btn${p.tool === t.key ? ' on' : ''}`} title={t.label} aria-label={t.label} aria-pressed={p.tool === t.key} onClick={() => p.onTool(t.key)}><Icon size={17} /></button>;
        })}
      </div>
      <span className="map-tb-sep" />
      <div className="map-tb-group" role="radiogroup" aria-label="Colour">
        {MAP_COLORS.map((c) => (
          <button key={c.value} role="radio" aria-checked={p.color === c.value} className={`map-dot${p.color === c.value ? ' on' : ''}`} style={{ background: c.value }} title={c.name} aria-label={c.name} onClick={() => p.onColor(c.value)} />
        ))}
      </div>
      {drawing && <>
        <span className="map-tb-sep" />
        <div className="map-tb-group" role="radiogroup" aria-label="Pen width">
          {PEN_WIDTHS.map((w) => (
            <button key={w.value} role="radio" aria-checked={p.width === w.value} className={`icon-btn${p.width === w.value ? ' on' : ''}`} title={`${w.name} pen`} aria-label={`${w.name} pen`} onClick={() => p.onWidth(w.value)}>
              <span className="map-wdot" style={{ width: 4 + w.value * 1.5, height: 4 + w.value * 1.5 }} />
            </button>
          ))}
        </div>
      </>}
      <span className="map-tb-sep" />
      <div className="map-tb-group">
        <button className="icon-btn" title="Undo last stroke" aria-label="Undo last stroke" disabled={!p.canUndo} onClick={p.onUndo}><Undo2 size={17} /></button>
        <button className="icon-btn" title="Clear all strokes" aria-label="Clear all strokes" disabled={!p.canUndo} onClick={p.onClear}><Trash2 size={17} /></button>
      </div>
      <span className="map-tb-sep" />
      <div className="map-tb-group">
        <button className="icon-btn" title="Zoom out" aria-label="Zoom out" onClick={() => p.onZoom(1 / 1.25)}><ZoomOut size={17} /></button>
        <span className="map-zoom-label" aria-live="off">{Math.round(p.zoom * 100)}%</span>
        <button className="icon-btn" title="Zoom in" aria-label="Zoom in" onClick={() => p.onZoom(1.25)}><ZoomIn size={17} /></button>
        <button className="icon-btn" title="Fit to screen" aria-label="Fit to screen" onClick={p.onFit}><Maximize size={17} /></button>
      </div>
    </div>
  );
}
