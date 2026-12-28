/** Extract plain text from a TipTap/ProseMirror JSON doc and count words. */
export function docToText(doc: unknown): string {
  const out: string[] = [];
  const walk = (n: any) => {
    if (!n) return;
    if (n.type === 'text' && typeof n.text === 'string') out.push(n.text);
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'hardBreak') out.push('\n');
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(doc);
  return out.join('');
}

export function countWords(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).filter(Boolean).length;
}

export function docWordCount(doc: unknown): number {
  return countWords(docToText(doc));
}

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };
