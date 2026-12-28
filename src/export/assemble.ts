import type { Book, Chapter, ChapterKind } from '../data/types';
import { CHAPTER_KIND_LABELS } from '../data/repo';
import { docToHtml, esc, isDocEmpty } from './docToHtml';

export interface ExportOptions {
  template: 'classic' | 'modern' | 'romance';
  includeFront: boolean;
  includeBack: boolean;
  includeToc: boolean;
  chapterNumbering: 'number' | 'word' | 'none';
  dropCaps: boolean;
  sceneBreakStyle: 'asterisks' | 'ornament' | 'blank';
  trimSize: '5x8' | '5.5x8.5' | '6x9' | 'a5';
  fontSize: number;
}

export const DEFAULT_OPTIONS: ExportOptions = {
  template: 'classic',
  includeFront: true,
  includeBack: true,
  includeToc: true,
  chapterNumbering: 'number',
  dropCaps: false,
  sceneBreakStyle: 'asterisks',
  trimSize: '6x9',
  fontSize: 11,
};

export interface Section {
  id: string;
  kind: ChapterKind;
  matter: 'front' | 'back' | 'body';
  title: string;
  subtitle?: string;
  number?: number;
  html: string;
  fileName: string;
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

export function numberToWords(n: number): string {
  if (n <= 0 || n > 200) return String(n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  const rest = n - 100 * Math.floor(n / 100);
  const hundreds = n >= 200 ? 'Two Hundred' : 'One Hundred';
  return hundreds + (rest ? ' ' + numberToWords(rest) : '');
}

export function slug(s: string): string {
  return (s || 'book').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'book';
}

export function sortChapters(chapters: Chapter[]) {
  const live = chapters.filter((c) => !c.trashedAt);
  const by = (m: string) => live.filter((c) => c.matter === m).sort((a, b) => a.order - b.order);
  return { front: by('front'), body: by('body'), back: by('back') };
}

function defaultCopyright(book: Book): string {
  const year = new Date().getFullYear();
  return `<p>Copyright &#169; ${year} ${esc(book.author || 'the author')}</p><p>All rights reserved. No part of this book may be reproduced in any form without written permission from the author, except for brief quotations in reviews.</p><p><em>${esc(book.title)}</em></p>`;
}

export function assembleBook(book: Book, chapters: Chapter[], opts: ExportOptions): Section[] {
  const { front, body, back } = sortChapters(chapters);
  const sections: Section[] = [];
  let n = 0;
  let idx = 0;
  const mk = (c: Chapter): Section => {
    idx++;
    const matter = c.matter;
    let number: number | undefined;
    if (matter === 'body' && c.kind === 'chapter') number = ++n;
    const title = c.title?.trim() || CHAPTER_KIND_LABELS[c.kind];
    const numLabel =
      number !== undefined && opts.chapterNumbering !== 'none'
        ? opts.chapterNumbering === 'word' ? `Chapter ${numberToWords(number)}` : `Chapter ${number}`
        : '';
    let inner = isDocEmpty(c.content) ? '' : docToHtml(c.content);
    if (!inner && c.kind === 'copyright') inner = defaultCopyright(book);
    const header =
      `<header>${numLabel ? `<p class="chapter-number">${esc(numLabel)}</p>` : ''}` +
      `<h1 class="chapter-title">${esc(title)}</h1>` +
      `${c.subtitle ? `<p class="chapter-subtitle">${esc(c.subtitle)}</p>` : ''}</header>`;
    return {
      id: c.id,
      kind: c.kind,
      matter,
      title,
      subtitle: c.subtitle,
      number,
      html: `<section class="chapter kind-${c.kind} matter-${matter}">${header}${inner}</section>`,
      fileName: `section${String(idx).padStart(3, '0')}.xhtml`,
    };
  };

  const frontList = opts.includeFront ? front : [];
  for (const c of frontList) {
    if (c.kind === 'toc') {
      if (!opts.includeToc) continue;
      idx++;
      sections.push({ id: c.id, kind: 'toc', matter: 'front', title: c.title || 'Contents', html: '', fileName: `section${String(idx).padStart(3, '0')}.xhtml` });
    } else sections.push(mk(c));
  }
  // A TOC requested but no toc chapter exists: put one after front matter.
  if (opts.includeToc && !sections.some((s) => s.kind === 'toc')) {
    idx++;
    sections.push({ id: 'toc', kind: 'toc', matter: 'front', title: 'Contents', html: '', fileName: `section${String(idx).padStart(3, '0')}.xhtml` });
  }
  for (const c of body) sections.push(mk(c));
  if (opts.includeBack) for (const c of back) sections.push(mk(c));

  const entries = sections.filter((s) => s.matter === 'body' || (s.matter === 'back'));
  for (const s of sections) {
    if (s.kind === 'toc') {
      const items = entries.map((e) => `<li><a href="${e.fileName}">${esc(e.number !== undefined && opts.chapterNumbering !== 'none' ? `${opts.chapterNumbering === 'word' ? numberToWords(e.number) : e.number}. ${e.title}` : e.title)}</a></li>`).join('');
      s.html = `<section class="chapter kind-toc matter-front"><header><h1 class="chapter-title">${esc(s.title)}</h1></header><nav class="toc"><ol>${items}</ol></nav></section>`;
    }
  }
  return sections;
}
