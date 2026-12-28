import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal } from '../../ui';
import type { MoodItem } from '../../data/visualTypes';
import DraftText from './DraftText';
import { isTyping } from './actions';

interface Props { items: MoodItem[]; onCaption: (id: string, caption: string) => void }

export default function Gallery({ items, onCaption }: Props) {
  const imgs = useMemo(() => items.filter((i) => i.kind === 'image' && i.imageDataUrl).sort((a, b) => a.createdAt - b.createdAt), [items]);
  const [openId, setOpenId] = useState<string | null>(null);
  const idx = openId ? imgs.findIndex((i) => i.id === openId) : -1;
  const go = (d: number) => { if (imgs.length) setOpenId(imgs[(idx + d + imgs.length) % imgs.length].id); };

  useEffect(() => {
    if (idx < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!imgs.length) return <div className="empty"><div><h2>No pictures yet</h2><p>Add images to this board and they will show up here.</p></div></div>;
  const cur = idx >= 0 ? imgs[idx] : null;
  return (
    <>
      <div className="mood-masonry">
        {imgs.map((i) => (
          <figure key={i.id} className="mood-tile">
            <button onClick={() => setOpenId(i.id)} aria-label={i.caption ? `Open ${i.caption}` : 'Open image'}><img src={i.imageDataUrl} alt={i.caption || 'Mood board image'} loading="lazy" /></button>
            {i.caption && <figcaption>{i.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {cur && (
        <Modal wide title={`Image ${idx + 1} of ${imgs.length}`} onClose={() => setOpenId(null)}>
          <div className="mood-lightbox">
            <button className="icon-btn" title="Previous" aria-label="Previous image" onClick={() => go(-1)}><ChevronLeft size={22} /></button>
            <img src={cur.imageDataUrl} alt={cur.caption || 'Mood board image'} />
            <button className="icon-btn" title="Next" aria-label="Next image" onClick={() => go(1)}><ChevronRight size={22} /></button>
          </div>
          <DraftText key={cur.id} className="input" style={{ marginTop: 12, width: '100%' }} value={cur.caption} placeholder="Add a caption…" ariaLabel="Caption" onCommit={(v) => onCaption(cur.id, v)} />
        </Modal>
      )}
    </>
  );
}
