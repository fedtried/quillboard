import {
  AlignmentType, Document, HeadingLevel, ImageRun, Packer, PageBreak, Paragraph, TextRun, LevelFormat,
} from 'docx';
import type { Book, Chapter } from '../data/types';
import { sortChapters, numberToWords, type ExportOptions } from './assemble';
import { CHAPTER_KIND_LABELS } from '../data/repo';
import { isDocEmpty } from './docToHtml';

type Child = Paragraph;

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function imageDims(bytes: Uint8Array): { w: number; h: number } | null {
  // PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { w: dv.getUint32(16), h: dv.getUint32(20) };
  }
  // GIF
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return { w: bytes[6] | (bytes[7] << 8), h: bytes[8] | (bytes[9] << 8) };
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i < bytes.length - 9) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8] };
      }
      i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
    }
  }
  return null;
}

interface Ctx { opts: ExportOptions }

function runs(n: any, base: { bold?: boolean; italics?: boolean; size?: number } = {}): any[] {
  if (!n) return [];
  if (n.type === 'text') {
    const marks: any[] = n.marks ?? [];
    const has = (t: string) => marks.some((m) => m.type === t);
    return [new TextRun({
      text: String(n.text ?? ''),
      bold: base.bold || has('bold') || undefined,
      italics: base.italics || has('italic') || undefined,
      underline: has('underline') ? {} : undefined,
      strike: has('strike') || undefined,
      font: has('code') ? 'Courier New' : undefined,
      highlight: has('highlight') ? 'yellow' : undefined,
      size: base.size,
    })];
  }
  if (n.type === 'hardBreak') return [new TextRun({ break: 1 })];
  return Array.isArray(n.content) ? n.content.flatMap((c: any) => runs(c, base)) : [];
}

function align(n: any) {
  switch (n?.attrs?.textAlign) {
    case 'center': return AlignmentType.CENTER;
    case 'right': return AlignmentType.RIGHT;
    case 'justify': return AlignmentType.JUSTIFIED;
    default: return undefined;
  }
}

function block(n: any, ctx: Ctx, out: Child[], listCtx?: { ordered: boolean; level: number }, quote = false): void {
  if (!n) return;
  switch (n.type) {
    case 'doc':
      (n.content ?? []).forEach((c: any) => block(c, ctx, out));
      break;
    case 'paragraph':
      out.push(new Paragraph({
        children: runs(n, quote ? { italics: true } : {}),
        alignment: align(n),
        indent: quote ? { left: 720 } : undefined,
        spacing: { after: 160, line: 320 },
        numbering: listCtx ? { reference: listCtx.ordered ? 'ordered' : 'bullets', level: Math.min(listCtx.level, 4) } : undefined,
      }));
      break;
    case 'heading': {
      const l = Number(n.attrs?.level) || 1;
      out.push(new Paragraph({
        children: runs(n),
        heading: l === 1 ? HeadingLevel.HEADING_2 : l === 2 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_4,
        alignment: align(n),
        spacing: { before: 240, after: 120 },
      }));
      break;
    }
    case 'bulletList':
    case 'orderedList':
      (n.content ?? []).forEach((li: any) => {
        (li.content ?? []).forEach((c: any) => {
          if (c.type === 'bulletList' || c.type === 'orderedList') {
            const lvl = (listCtx?.level ?? 0) + 1;
            (c.content ?? []).forEach((li2: any) => (li2.content ?? []).forEach((c2: any) => block(c2, ctx, out, { ordered: c.type === 'orderedList', level: lvl })));
          } else block(c, ctx, out, { ordered: n.type === 'orderedList', level: listCtx?.level ?? 0 });
        });
      });
      break;
    case 'blockquote':
      (n.content ?? []).forEach((c: any) => block(c, ctx, out, undefined, true));
      break;
    case 'codeBlock': {
      const text = (n.content ?? []).map((c: any) => c.text ?? '').join('');
      text.split('\n').forEach((line: string) => out.push(new Paragraph({ children: [new TextRun({ text: line, font: 'Courier New', size: 20 })] })));
      break;
    }
    case 'sceneBreak':
    case 'horizontalRule':
      out.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 240, after: 240 },
        children: [new TextRun(ctx.opts.sceneBreakStyle === 'ornament' ? '❧' : ctx.opts.sceneBreakStyle === 'blank' ? ' ' : '* * *')],
      }));
      break;
    case 'image': {
      const src = String(n.attrs?.src ?? '');
      const m = /^data:image\/(png|jpe?g|gif|bmp);base64,(.*)$/s.exec(src);
      if (!m) break;
      try {
        const bytes = b64ToBytes(m[2]);
        const dims = imageDims(bytes);
        const w = 400;
        const h = dims && dims.w ? Math.round((dims.h / dims.w) * w) : 300;
        const type = m[1] === 'jpeg' || m[1] === 'jpg' ? 'jpg' : (m[1] as 'png' | 'gif' | 'bmp');
        out.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new ImageRun({ type, data: bytes, transformation: { width: w, height: h } } as any)],
        }));
      } catch { /* skip undecodable image */ }
      break;
    }
    default:
      (n.content ?? []).forEach((c: any) => block(c, ctx, out, listCtx, quote));
  }
}

export async function exportDocx(book: Book, chapters: Chapter[], opts: ExportOptions): Promise<Blob> {
  const ctx: Ctx = { opts };
  const { front, body, back } = sortChapters(chapters);
  const list = [
    ...(opts.includeFront ? front.filter((c) => c.kind !== 'toc') : []),
    ...body,
    ...(opts.includeBack ? back : []),
  ];

  const children: Child[] = [];
  children.push(new Paragraph({ spacing: { before: 3600 }, alignment: AlignmentType.CENTER, heading: HeadingLevel.TITLE, children: [new TextRun({ text: book.title || 'Untitled', bold: true, size: 56 })] }));
  if (book.subtitle) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [new TextRun({ text: book.subtitle, italics: true, size: 30 })] }));
  children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 800 }, children: [new TextRun({ text: book.author || '', size: 28 })] }));

  let n = 0;
  for (const c of list) {
    const title = c.title?.trim() || CHAPTER_KIND_LABELS[c.kind];
    let label = '';
    if (c.matter === 'body' && c.kind === 'chapter') {
      n++;
      if (opts.chapterNumbering === 'number') label = `Chapter ${n}`;
      else if (opts.chapterNumbering === 'word') label = `Chapter ${numberToWords(n)}`;
    }
    children.push(new Paragraph({ children: [new PageBreak()] }));
    if (label) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600, after: 120 }, children: [new TextRun({ text: label, allCaps: true, size: 22 })] }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { before: label ? 0 : 600, after: 240 }, children: [new TextRun({ text: title })] }));
    if (c.subtitle) children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [new TextRun({ text: c.subtitle, italics: true })] }));
    if (!isDocEmpty(c.content)) block(c.content, ctx, children);
  }

  const bullet = (level: number) => ({ level, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 + level * 360, hanging: 360 } } } });
  const decimal = (level: number) => ({ level, format: LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 + level * 360, hanging: 360 } } } });

  const doc = new Document({
    creator: book.author || 'Quillboard',
    title: book.title,
    styles: { default: { document: { run: { font: 'Georgia', size: Math.round(opts.fontSize * 2) } } } },
    numbering: {
      config: [
        { reference: 'bullets', levels: [0, 1, 2, 3, 4].map(bullet) },
        { reference: 'ordered', levels: [0, 1, 2, 3, 4].map(decimal) },
      ],
    },
    sections: [{ children }],
  });
  return Packer.toBlob(doc);
}
