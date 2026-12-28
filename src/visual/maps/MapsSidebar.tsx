import { Link } from 'react-router-dom';
import { Plus, MoreHorizontal, Pencil, Copy, Trash2, Map as MapIcon } from 'lucide-react';
import { Dropdown } from '../../ui';
import type { MapPin } from '../../data/visualTypes';
import { pinIcon } from './mapIcons';

export interface MapListItem { id: string; name: string; createdAt: number; updatedAt: number }

interface Props {
  bookId: string; maps: MapListItem[]; activeId?: string; pins: MapPin[];
  onNew: () => void; onRename: (m: MapListItem) => void; onDuplicate: (m: MapListItem) => void; onDelete: (m: MapListItem) => void;
  onFocusPin: (id: string) => void;
}

export default function MapsSidebar({ bookId, maps, activeId, pins, onNew, onRename, onDuplicate, onDelete, onFocusPin }: Props) {
  return (
    <div className="map-side">
      <div className="board-switch">
        <div className="section-head">
          <span>Maps</span><span className="grow" />
          <button className="icon-btn board-switch-add" title="New map" aria-label="New map" onClick={onNew}><Plus size={15} /></button>
        </div>
        {maps.length === 0 && <div className="map-side-muted">No maps yet</div>}
        {maps.map((m) => (
          <div key={m.id} className="map-row">
            <Link to={`/book/${bookId}/visual/maps/${m.id}`} className={`board-chip${activeId === m.id ? ' active' : ''}`} aria-current={activeId === m.id ? 'page' : undefined}>
              <MapIcon size={15} /><span className="label">{m.name || 'Untitled map'}</span>
            </Link>
            <Dropdown align="right" trigger={(open) => <button className="icon-btn map-row-more" title="Map options" aria-label={`Options for ${m.name}`} onClick={open}><MoreHorizontal size={15} /></button>}>
              {(close) => <>
                <button className="menu-item" onClick={() => { close(); onRename(m); }}><Pencil size={14} /> Rename</button>
                <button className="menu-item" onClick={() => { close(); onDuplicate(m); }}><Copy size={14} /> Duplicate</button>
                <div className="menu-sep" />
                <button className="menu-item danger" onClick={() => { close(); onDelete(m); }}><Trash2 size={14} /> Delete</button>
              </>}
            </Dropdown>
          </div>
        ))}
      </div>
      {activeId && (
        <div className="board-switch">
          <div className="section-head"><span>Pins on this map</span></div>
          {pins.length === 0 && <div className="map-side-muted">Choose the pin tool and click the map.</div>}
          {pins.map((p) => {
            const Icon = pinIcon(p.icon);
            return (
              <button key={p.id} className="board-chip map-pin-row" onClick={() => onFocusPin(p.id)} title="Centre the map on this place">
                <span className="map-pin-dot" style={{ background: p.color }}><Icon size={11} /></span>
                <span className="label">{p.label || 'Unnamed place'}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
