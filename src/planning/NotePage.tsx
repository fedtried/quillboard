import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import { Camera, X, Plus, ArrowUp, ArrowDown, Lightbulb, LightbulbOff, Bold, Italic, Heading2, Heading3, List, ListOrdered, Quote, Link as LinkIcon } from 'lucide-react';
import { askText, Dropdown, InlineEdit } from '../ui';
import { editorExtensions } from '../ui/editorExtensions';
import { updateNote } from '../data/repo';
import { newId } from '../data/ids';
import { NOTE_TEMPLATES } from '../data/templates';
import type { Attribute, AttributeGroup, Note, QA } from '../data/types';
import { useAutosave } from './shared';
import { hintSource } from './templateHint';

interface Model { attributes: Attribute[]; groups: AttributeGroup[]; qa: QA[] }

function move<T>(arr: T[], i: number, d: number): T[] {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const n = [...arr];
  [n[i], n[j]] = [n[j], n[i]];
  return n;
}

/** Rerender on every editor transaction (for toolbar active state). */
function useTick(editor: Editor | null) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const f = () => set((x) => x + 1);
    editor.on('transaction', f);
    return () => { editor.off('transaction', f); };
  }, [editor]);
}

export default function NotePage({ note, onEditor }: { note: Note; onEditor: (e: Editor | null) => void }) {
  const noteId = note.id;
  const [model, setModel] = useState<Model>({ attributes: note.attributes, groups: note.groups, qa: note.qa });
  const modelRef = useRef(model);
  const modelSave = useAutosave(300);
  const bodySave = useAutosave(600);
  const fileRef = useRef<HTMLInputElement>(null);

  const commit = (next: Model) => {
    modelRef.current = next;
    setModel(next);
    modelSave.schedule(() => updateNote(noteId, { attributes: next.attributes, groups: next.groups, qa: next.qa }));
  };
  const patch = (p: Partial<Model>) => commit({ ...modelRef.current, ...p });

  const editor = useEditor({
    extensions: editorExtensions('Write anything about this note…'),
    content: (note.content as any) ?? undefined,
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      bodySave.schedule(() => updateNote(noteId, { content: json }));
    },
  }, [noteId]);
  useEffect(() => { onEditor(editor); return () => onEditor(null); }, [editor]); // eslint-disable-line react-hooks/exhaustive-deps
  useTick(editor);

  const onFile = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => updateNote(noteId, { imageDataUrl: String(r.result) });
    r.readAsDataURL(f);
  };

  const setLink = async () => {
    if (!editor) return;
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = await askText('Link URL', prev ?? 'https://');
    if (url === null) return;
    if (url === '') editor.chain().focus().extendMarkRange('link').unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addTemplate = (id: string) => {
    const t = NOTE_TEMPLATES.find((x) => x.id === id)!;
    const m = modelRef.current;
    commit({
      attributes: [...m.attributes, ...t.attributes.map((a) => ({ ...a, id: newId() }))],
      groups: [...m.groups, ...t.groups.map((g) => ({ id: newId(), name: g.name, attributes: g.attributes.map((a) => ({ ...a, id: newId() })) }))],
      qa: [...m.qa, ...t.qa.map((q) => ({ id: newId(), question: q.question, answer: '' }))],
    });
  };

  // Plain-language hints for each field. Shown as a small line under the field, or as a tooltip when switched off.
  const [showHints, setShowHints] = useState(() => { try { return localStorage.getItem('qb-hints') !== 'off'; } catch { return true; } });
  const toggleHints = () => setShowHints((v) => { const n = !v; try { localStorage.setItem('qb-hints', n ? 'on' : 'off'); } catch { /* ignore */ } return n; });
  const hints = hintSource({ templateId: note.templateId, attributes: model.attributes, groups: model.groups });

  const setAttrs = (list: Attribute[], i: number, p: Partial<Attribute>) => list.map((a, k) => (k === i ? { ...a, ...p } : a));

  const attrRows = (list: Attribute[], onChange: (l: Attribute[]) => void, groupName?: string) => (
    <>
      {list.map((a, i) => {
        const hint = hints.keyHint(a.key, groupName);
        return (
        <div className={`pl-attr-wrap${showHints && hint ? ' has-hint' : ''}`} key={a.id}>
        <div className="pl-attr-row">
          <input className="pl-cell pl-key" placeholder="Attribute" aria-label="Attribute name" title={hint} value={a.key} onChange={(e) => onChange(setAttrs(list, i, { key: e.target.value }))} />
          <input className="pl-cell" placeholder="Value" aria-label="Attribute value" value={a.value} onChange={(e) => onChange(setAttrs(list, i, { value: e.target.value }))} />
          <span className="pl-row-tools">
            <button className="icon-btn" title="Move up" aria-label="Move up" disabled={i === 0} onClick={() => onChange(move(list, i, -1))}><ArrowUp size={13} /></button>
            <button className="icon-btn" title="Move down" aria-label="Move down" disabled={i === list.length - 1} onClick={() => onChange(move(list, i, 1))}><ArrowDown size={13} /></button>
            <button className="icon-btn" title="Remove attribute" aria-label="Remove attribute" onClick={() => onChange(list.filter((_, k) => k !== i))}><X size={14} /></button>
          </span>
        </div>
        {showHints && hint && <div className="pl-hint">{hint}</div>}
        </div>
        );
      })}
    </>
  );

  const m = model;
  const tb = (active: boolean, title: string, icon: React.ReactNode, run: () => void) => (
    <button type="button" className={`icon-btn${active ? ' on' : ''}`} title={title} aria-label={title} aria-pressed={active} onMouseDown={(e) => e.preventDefault()} onClick={run}>{icon}</button>
  );

  return (
    <div className="pl-note">
      <div className="pl-note-top">
        <div className="pl-note-titles">
          <InlineEdit as="textarea" className="pl-title" value={note.title} placeholder="New note…" onChange={(v) => updateNote(noteId, { title: v })} />
          <InlineEdit as="textarea" multiline className="pl-desc" value={note.description} placeholder="Short description…" onChange={(v) => updateNote(noteId, { description: v })} />
        </div>
        <div className="pl-image">
          {note.imageDataUrl ? (
            <div className="pl-image-has">
              <img src={note.imageDataUrl} alt="" />
              <div className="pl-image-actions">
                <button className="btn sm" onClick={() => fileRef.current?.click()}>Replace</button>
                <button className="btn sm danger" onClick={() => updateNote(noteId, { imageDataUrl: undefined })}>Remove</button>
              </div>
            </div>
          ) : (
            <button className="pl-image-add" onClick={() => fileRef.current?.click()} title="Add image"><Camera size={22} /><span>Add image</span></button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </div>

      <div className="card pl-attrs">
        {(hints.about || m.attributes.length + m.groups.length > 0) && (
          <div className="pl-hint-bar">
            <span className="pl-hint-about">{hints.templateName && hints.about ? <><b>{hints.templateName}.</b> {hints.about}</> : 'Hover a field name for a hint about what it means.'}</span>
            <button className="btn sm ghost" onClick={toggleHints} title={showHints ? 'Hide the hint under each field (still shown when you hover)' : 'Show a hint under each field'} aria-pressed={showHints}>
              {showHints ? <LightbulbOff size={13} /> : <Lightbulb size={13} />} {showHints ? 'Hide hints' : 'Show hints'}
            </button>
          </div>
        )}
        {m.attributes.length > 0 && <div className="pl-table">{attrRows(m.attributes, (attributes) => patch({ attributes }))}</div>}

        {m.groups.map((g, gi) => {
          const setG = (p: Partial<AttributeGroup>) => patch({ groups: m.groups.map((x, k) => (k === gi ? { ...x, ...p } : x)) });
          return (
            <div className="pl-group" key={g.id}>
              <div className="pl-group-head">
                <input className="pl-cell pl-group-name" placeholder="Group name" aria-label="Group name" value={g.name} onChange={(e) => setG({ name: e.target.value })} />
                <button className="icon-btn" title="Move group up" aria-label="Move group up" disabled={gi === 0} onClick={() => patch({ groups: move(m.groups, gi, -1) })}><ArrowUp size={13} /></button>
                <button className="icon-btn" title="Move group down" aria-label="Move group down" disabled={gi === m.groups.length - 1} onClick={() => patch({ groups: move(m.groups, gi, 1) })}><ArrowDown size={13} /></button>
                <button className="icon-btn" title="Remove group" aria-label="Remove group" onClick={() => patch({ groups: m.groups.filter((_, k) => k !== gi) })}><X size={14} /></button>
              </div>
              {showHints && hints.groupHint(g.name) && <div className="pl-hint pl-hint-group">{hints.groupHint(g.name)}</div>}
              <div className="pl-table">{attrRows(g.attributes, (attributes) => setG({ attributes }), g.name)}</div>
              <button className="btn sm ghost" onClick={() => setG({ attributes: [...g.attributes, { id: newId(), key: '', value: '' }] })}><Plus size={13} /> Add attribute</button>
            </div>
          );
        })}

        {m.qa.map((q, qi) => (
          <div className="pl-qa" key={q.id}>
            <div className="pl-qa-head">
              <input className="pl-cell pl-q" placeholder="Question" aria-label="Question" value={q.question} onChange={(e) => patch({ qa: m.qa.map((x, k) => (k === qi ? { ...x, question: e.target.value } : x)) })} />
              <button className="icon-btn" title="Remove Q&A" aria-label="Remove Q&A" onClick={() => patch({ qa: m.qa.filter((_, k) => k !== qi) })}><X size={14} /></button>
            </div>
            <textarea className="pl-cell pl-a" placeholder="Answer…" aria-label="Answer" rows={2} value={q.answer} onChange={(e) => patch({ qa: m.qa.map((x, k) => (k === qi ? { ...x, answer: e.target.value } : x)) })} />
          </div>
        ))}

        <div className="pl-attrs-foot">
          <button className="btn sm ghost" onClick={() => patch({ attributes: [...m.attributes, { id: newId(), key: '', value: '' }] })}><Plus size={13} /> Add attribute</button>
          <button className="btn sm ghost" onClick={() => patch({ groups: [...m.groups, { id: newId(), name: '', attributes: [{ id: newId(), key: '', value: '' }] }] })}><Plus size={13} /> Add group</button>
          <button className="btn sm ghost" onClick={() => patch({ qa: [...m.qa, { id: newId(), question: '', answer: '' }] })}><Plus size={13} /> Add Q&amp;A</button>
          <span style={{ flex: 1 }} />
          <Dropdown align="right" trigger={(open) => <button className="btn sm" onClick={open}>Add template</button>}>
            {(close) => (
              <div style={{ minWidth: 200 }}>
                <div className="menu-label">Append template</div>
                {NOTE_TEMPLATES.map((t) => <button key={t.id} className="menu-item" title={t.description} onClick={() => { close(); addTemplate(t.id); }}>{t.name}</button>)}
              </div>
            )}
          </Dropdown>
        </div>
      </div>

      <div className="pl-body">
        <div className="pl-toolbar" role="toolbar" aria-label="Formatting">
          {tb(!!editor?.isActive('bold'), 'Bold', <Bold size={15} />, () => editor?.chain().focus().toggleBold().run())}
          {tb(!!editor?.isActive('italic'), 'Italic', <Italic size={15} />, () => editor?.chain().focus().toggleItalic().run())}
          {tb(!!editor?.isActive('heading', { level: 2 }), 'Heading 2', <Heading2 size={15} />, () => editor?.chain().focus().toggleHeading({ level: 2 }).run())}
          {tb(!!editor?.isActive('heading', { level: 3 }), 'Heading 3', <Heading3 size={15} />, () => editor?.chain().focus().toggleHeading({ level: 3 }).run())}
          {tb(!!editor?.isActive('bulletList'), 'Bullet list', <List size={15} />, () => editor?.chain().focus().toggleBulletList().run())}
          {tb(!!editor?.isActive('orderedList'), 'Numbered list', <ListOrdered size={15} />, () => editor?.chain().focus().toggleOrderedList().run())}
          {tb(!!editor?.isActive('blockquote'), 'Quote', <Quote size={15} />, () => editor?.chain().focus().toggleBlockquote().run())}
          {tb(!!editor?.isActive('link'), 'Link', <LinkIcon size={15} />, setLink)}
        </div>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
