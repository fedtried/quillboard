import type { Book, Chapter } from '../data/types';
import { exportBackup } from '../data/repo';
import { sortChapters, numberToWords, type ExportOptions } from './assemble';
import { docToMarkdown } from './docToHtml';
import { CHAPTER_KIND_LABELS } from '../data/repo';

export function exportMarkdown(book: Book, chapters: Chapter[], opts: ExportOptions): Blob {
  const { front, body, back } = sortChapters(chapters);
  const list = [
    ...(opts.includeFront ? front.filter((c) => c.kind !== 'toc') : []),
    ...body,
    ...(opts.includeBack ? back : []),
  ];
  const parts: string[] = [`# ${book.title || 'Untitled'}`];
  if (book.subtitle) parts.push(`*${book.subtitle}*`);
  if (book.author) parts.push(`By ${book.author}`);
  let n = 0;
  for (const c of list) {
    const title = c.title?.trim() || CHAPTER_KIND_LABELS[c.kind];
    let prefix = '';
    if (c.matter === 'body' && c.kind === 'chapter') {
      n++;
      if (opts.chapterNumbering === 'number') prefix = `Chapter ${n}: `;
      else if (opts.chapterNumbering === 'word') prefix = `Chapter ${numberToWords(n)}: `;
    }
    parts.push(`## ${prefix}${title}`);
    if (c.subtitle) parts.push(`*${c.subtitle}*`);
    const md = docToMarkdown(c.content);
    if (md) parts.push(md);
  }
  return new Blob([parts.join('\n\n') + '\n'], { type: 'text/markdown;charset=utf-8' });
}

export async function exportBackupJson(bookId: string): Promise<Blob> {
  const data = await exportBackup(bookId);
  return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
}
