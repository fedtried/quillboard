// Shared TipTap extension set used by both the manuscript editor and planning notes.
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import TextAlign from '@tiptap/extension-text-align';
import Image from '@tiptap/extension-image';
import { Node, mergeAttributes } from '@tiptap/core';

/** A centered "* * *" scene break, exported as <hr class="scene-break"> in HTML. */
export const SceneBreak = Node.create({
  name: 'sceneBreak',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML() { return [{ tag: 'hr.scene-break' }, { tag: 'hr' }]; },
  renderHTML({ HTMLAttributes }) { return ['hr', mergeAttributes(HTMLAttributes, { class: 'scene-break' })]; },
  addCommands() {
    return {
      setSceneBreak: () => ({ chain }: any) => chain().insertContent({ type: this.name }).createParagraphNear().run(),
    } as any;
  },
});

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sceneBreak: { setSceneBreak: () => ReturnType };
  }
}

export function editorExtensions(placeholder = 'Begin writing here…') {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      horizontalRule: false,
      link: { openOnClick: false, autolink: true },
    }),
    Placeholder.configure({ placeholder, emptyEditorClass: 'is-editor-empty' }),
    CharacterCount,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Image.configure({ allowBase64: true, inline: false }),
    SceneBreak,
  ];
}
