import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { initials } from './layout';

export type PersonData = {
  noteId: string;
  name: string;
  role: string;
  image?: string;
  color: string;
  onOpen: (noteId: string) => void;
};
export type PersonNode = Node<PersonData, 'person'>;

const SIDES: [Position, string][] = [
  [Position.Top, 'top'],
  [Position.Right, 'right'],
  [Position.Bottom, 'bottom'],
  [Position.Left, 'left'],
];

export default function WebNode({ data, selected }: NodeProps<PersonNode>) {
  return (
    <div className={`web-node${selected ? ' selected' : ''}`} onDoubleClick={() => data.onOpen(data.noteId)} title="Double-click to open this note">
      <div className="web-portrait" style={{ borderColor: data.color }}>
        {data.image ? (
          <img src={data.image} alt="" draggable={false} />
        ) : (
          <span className="web-initials" style={{ background: data.color }}>{initials(data.name)}</span>
        )}
        {SIDES.map(([pos, id]) => (
          <Handle key={id} id={id} type="source" position={pos} className="web-handle" />
        ))}
      </div>
      <div className="web-name">{data.name}</div>
      {data.role && <div className="web-role">{data.role}</div>}
    </div>
  );
}
