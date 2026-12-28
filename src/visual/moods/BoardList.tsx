import { Link } from 'react-router-dom';
import { Copy, Images, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Dropdown } from '../../ui';
import type { MoodBoard } from '../../data/visualTypes';

interface Props {
  bookId: string; boards: MoodBoard[]; activeId?: string;
  onNew: () => void; onRename: (b: MoodBoard) => void; onDuplicate: (b: MoodBoard) => void; onDelete: (b: MoodBoard) => void;
}

export default function BoardList({ bookId, boards, activeId, onNew, onRename, onDuplicate, onDelete }: Props) {
  return (
    <div>
      <div className="section-head"><span>Boards</span><span className="grow" />
        <button className="icon-btn board-switch-add" title="New board" aria-label="New board" onClick={onNew}><Plus size={15} /></button>
      </div>
      <div className="board-switch" style={{ borderBottom: 'none' }}>
        {boards.map((b) => (
          <div key={b.id} className={`board-chip${b.id === activeId ? ' active' : ''}`}>
            <Images size={15} />
            <Link className="label" to={`/book/${bookId}/visual/moods/${b.id}`} aria-current={b.id === activeId ? 'page' : undefined}>{b.name}</Link>
            <Dropdown align="right" trigger={(open) => <button className="icon-btn mood-more" title="Board options" aria-label={`Options for ${b.name}`} onClick={open}><MoreHorizontal size={15} /></button>}>
              {(close) => <>
                <button className="menu-item" onClick={() => { close(); onRename(b); }}><Pencil size={14} /> Rename</button>
                <button className="menu-item" onClick={() => { close(); onDuplicate(b); }}><Copy size={14} /> Duplicate</button>
                <div className="menu-sep" />
                <button className="menu-item danger" onClick={() => { close(); onDelete(b); }}><Trash2 size={14} /> Delete</button>
              </>}
            </Dropdown>
          </div>
        ))}
        {boards.length === 0 && <div className="tree-empty" style={{ paddingLeft: 10 }}>No boards yet</div>}
      </div>
    </div>
  );
}
