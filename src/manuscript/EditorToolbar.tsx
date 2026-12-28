import { askText } from '../ui';
import type { ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Heading1, Heading2, Heading3, Italic, Link2, List, ListOrdered,
  Quote, RemoveFormatting, SeparatorHorizontal, Strikethrough, Underline,
} from 'lucide-react';

function Btn({ title, on, onClick, children }: { title: string; on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button className={`icon-btn${on ? ' on' : ''}`} title={title} aria-label={title} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

export default function EditorToolbar({ editor, hidden }: { editor: Editor; hidden?: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
      h1: e.isActive('heading', { level: 1 }), h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }),
      quote: e.isActive('blockquote'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'),
      left: e.isActive({ textAlign: 'left' }), center: e.isActive({ textAlign: 'center' }), right: e.isActive({ textAlign: 'right' }),
      link: e.isActive('link'),
    }),
  });
  const c = () => editor.chain().focus();
  const setLink = async () => {
    const prev = (editor.getAttributes('link').href as string | undefined) ?? '';
    const url = await askText('Link URL (leave empty to remove)', prev);
    if (url === null) return;
    if (url.trim() === '') c().extendMarkRange('link').unsetLink().run();
    else c().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };
  return (
    <div className={`ms-toolbar${hidden ? ' hidden' : ''}`} role="toolbar" aria-label="Formatting">
      <Btn title="Bold (Ctrl+B)" on={s.bold} onClick={() => c().toggleBold().run()}><Bold size={16} /></Btn>
      <Btn title="Italic (Ctrl+I)" on={s.italic} onClick={() => c().toggleItalic().run()}><Italic size={16} /></Btn>
      <Btn title="Underline (Ctrl+U)" on={s.underline} onClick={() => c().toggleUnderline().run()}><Underline size={16} /></Btn>
      <Btn title="Strikethrough" on={s.strike} onClick={() => c().toggleStrike().run()}><Strikethrough size={16} /></Btn>
      <span className="sep" />
      <Btn title="Heading 1" on={s.h1} onClick={() => c().toggleHeading({ level: 1 }).run()}><Heading1 size={16} /></Btn>
      <Btn title="Heading 2" on={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></Btn>
      <Btn title="Heading 3" on={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></Btn>
      <span className="sep" />
      <Btn title="Blockquote" on={s.quote} onClick={() => c().toggleBlockquote().run()}><Quote size={16} /></Btn>
      <Btn title="Bullet list" on={s.bullet} onClick={() => c().toggleBulletList().run()}><List size={16} /></Btn>
      <Btn title="Numbered list" on={s.ordered} onClick={() => c().toggleOrderedList().run()}><ListOrdered size={16} /></Btn>
      <span className="sep" />
      <Btn title="Align left" on={s.left} onClick={() => c().setTextAlign('left').run()}><AlignLeft size={16} /></Btn>
      <Btn title="Align center" on={s.center} onClick={() => c().setTextAlign('center').run()}><AlignCenter size={16} /></Btn>
      <Btn title="Align right" on={s.right} onClick={() => c().setTextAlign('right').run()}><AlignRight size={16} /></Btn>
      <span className="sep" />
      <Btn title="Scene break" onClick={() => c().setSceneBreak().run()}><SeparatorHorizontal size={16} /></Btn>
      <Btn title="Link" on={s.link} onClick={setLink}><Link2 size={16} /></Btn>
      <Btn title="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().run()}><RemoveFormatting size={16} /></Btn>
    </div>
  );
}
