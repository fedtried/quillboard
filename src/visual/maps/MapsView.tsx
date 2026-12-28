import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Map as MapIcon, Plus, ImagePlus, ImageOff, Download } from 'lucide-react';
import { db } from '../../data/db';
import { newId, now } from '../../data/ids';
import type { MapDoc } from '../../data/visualTypes';
import { Confirm, InlineEdit, Modal, toast } from '../../ui';
import { fileToDataUrl, imageSize } from '../../ui/imageUtils';
import { useVisualShell } from '../VisualNav';
import { useBookNotes } from '../useBookNotes';
import MapCanvas, { type MapCanvasHandle } from './MapCanvas';
import MapsSidebar, { type MapListItem } from './MapsSidebar';
import NewMapModal from './NewMapModal';
import { exportMapPng } from './exportPng';
import './maps.css';

export default function MapsView() {
  const { bookId = '', mapId } = useParams();
  const navigate = useNavigate();
  const notes = useBookNotes(bookId);
  const canvas = useRef<MapCanvasHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<MapListItem | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deleting, setDeleting] = useState<MapListItem | null>(null);

  // List without the heavy image data so re-renders stay cheap.
  const list = useLiveQuery(async () => {
    const all = await db.maps.where('bookId').equals(bookId).toArray();
    return all.map((m): MapListItem => ({ id: m.id, name: m.name, createdAt: m.createdAt, updatedAt: m.updatedAt }));
  }, [bookId]);
  const map = useLiveQuery(async () => (mapId ? (await db.maps.get(mapId)) ?? null : null), [mapId]);
  const maps = useMemo(() => (list ? [...list].sort((a, b) => a.createdAt - b.createdAt) : []), [list]);
  const validMap: MapDoc | undefined = map && map.bookId === bookId ? map : undefined;

  // No map in the URL: jump to the most recently updated one.
  useEffect(() => {
    if (mapId || !list || list.length === 0) return;
    const latest = [...list].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    navigate(`/book/${bookId}/visual/maps/${latest.id}`, { replace: true });
  }, [mapId, list, bookId, navigate]);

  const mapRef = useRef<MapDoc | undefined>(undefined);
  mapRef.current = validMap;

  const focusPin = useCallback((id: string) => canvas.current?.focusPin(id), []);
  const rename = (id: string, name: string) => { const n = name.trim(); if (n) void db.maps.update(id, { name: n, updatedAt: now() }); };

  const duplicate = async (item: MapListItem) => {
    const src = await db.maps.get(item.id);
    if (!src) return;
    const t = now();
    const copy: MapDoc = { ...src, id: newId(), name: `${src.name} copy`, createdAt: t, updatedAt: t };
    await db.maps.add(copy);
    navigate(`/book/${bookId}/visual/maps/${copy.id}`);
  };
  const remove = async (item: MapListItem) => {
    setDeleting(null);
    await db.maps.delete(item.id);
    if (item.id === mapId) navigate(`/book/${bookId}/visual/maps`, { replace: true });
    toast('Map deleted');
  };

  const replaceImage = async (file: File | undefined) => {
    const cur = mapRef.current;
    if (!file || !cur) return;
    if (!file.type.startsWith('image/')) { toast('Please choose an image file'); return; }
    try {
      const url = await fileToDataUrl(file, 2400);
      const s = await imageSize(url);
      await db.maps.update(cur.id, { imageDataUrl: url, aspect: s.w / Math.max(1, s.h), updatedAt: now() });
    } catch { toast('Could not use that image'); }
  };
  const removeImage = () => { const cur = mapRef.current; if (cur) void db.maps.update(cur.id, { imageDataUrl: undefined, updatedAt: now() }); };
  const savePng = async () => {
    const cur = mapRef.current;
    if (!cur) return;
    try { await exportMapPng(cur); } catch { toast('Could not save the picture'); }
  };

  const pins = validMap?.pins;
  const extraSidebar = useMemo(() => (
    <MapsSidebar bookId={bookId} maps={maps} activeId={validMap?.id} pins={pins ?? []} onNew={() => setCreating(true)}
      onRename={(m) => { setRenaming(m); setRenameText(m.name); }} onDuplicate={(m) => void duplicate(m)} onDelete={setDeleting} onFocusPin={focusPin} />
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [bookId, maps, validMap?.id, pins, focusPin]);

  const hasImage = !!validMap?.imageDataUrl;
  const mapName = validMap?.name;
  const curId = validMap?.id;
  const topbarRight = useMemo(() => (curId ? (
    <div className="map-topbar">
      <InlineEdit className="input map-name-input" value={mapName ?? ''} placeholder="Map name" onChange={(v) => rename(curId, v)} />
      <button className="btn sm" onClick={() => fileRef.current?.click()} title="Replace the background with your own picture"><ImagePlus size={14} /> {hasImage ? 'Replace image' : 'Add image'}</button>
      {hasImage && <button className="btn sm" onClick={removeImage} title="Go back to the drawn background"><ImageOff size={14} /> Remove image</button>}
      <button className="btn sm" onClick={() => void savePng()} title="Download the map as a PNG picture"><Download size={14} /> Save as picture</button>
    </div>
  ) : null), [curId, mapName, hasImage]); // eslint-disable-line react-hooks/exhaustive-deps

  const book = useVisualShell('maps', { title: mapName || 'Maps', extraSidebar, topbarRight });
  void book;

  let body;
  if (!mapId) {
    body = list === undefined ? null : list.length === 0 ? (
      <div className="empty"><div>
        <MapIcon size={44} strokeWidth={1.4} />
        <h2>Sketch your first map</h2>
        <p>Draw the harbour, the market, the rooftops. Pin places to your notes so you can see them.</p>
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={15} /> New map</button>
      </div></div>
    ) : null; // redirecting
  } else if (map === undefined) body = null;
  else if (!validMap) {
    body = <div className="empty"><div><MapIcon size={44} strokeWidth={1.4} /><h2>Map not found</h2><p>It may have been deleted.</p><Link className="btn" to={`/book/${bookId}/visual/maps`}>Back to maps</Link></div></div>;
  } else body = <MapCanvas key={validMap.id} ref={canvas} map={validMap} bookId={bookId} notes={notes} />;

  return (
    <div className="maps-root">
      {body}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void replaceImage(e.target.files?.[0]); e.target.value = ''; }} />
      {creating && <NewMapModal bookId={bookId} onClose={() => setCreating(false)} onCreated={(id) => { setCreating(false); navigate(`/book/${bookId}/visual/maps/${id}`); }} />}
      {renaming && (
        <Modal title="Rename map" onClose={() => setRenaming(null)} footer={<>
          <button className="btn" onClick={() => setRenaming(null)}>Cancel</button>
          <button className="btn primary" onClick={() => { rename(renaming.id, renameText); setRenaming(null); }}>Rename</button>
        </>}>
          <div className="field"><label htmlFor="rename-map">Name</label>
            <input id="rename-map" className="input" autoFocus value={renameText} onChange={(e) => setRenameText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { rename(renaming.id, renameText); setRenaming(null); } }} /></div>
        </Modal>
      )}
      {deleting && <Confirm title="Delete this map?" message={<>“{deleting.name}” and all its pins and drawings will be deleted. This can't be undone.</>} confirmLabel="Delete map" danger onCancel={() => setDeleting(null)} onConfirm={() => void remove(deleting)} />}
    </div>
  );
}
