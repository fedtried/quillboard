import type { Book, Chapter } from '../data/types';
import { assembleBook, type ExportOptions } from './assemble';
import { bookCss, pageSize } from './styles';
import { esc } from './docToHtml';

export interface PrintHtmlOptions {
  /** Only include the title page + this many body sections (for the live preview). */
  previewOnly?: boolean;
  /** Include the floating Print button. */
  printButton?: boolean;
}

export function buildPrintHtml(book: Book, chapters: Chapter[], opts: ExportOptions, extra: PrintHtmlOptions = {}): string {
  let sections = assembleBook(book, chapters, opts);
  if (extra.previewOnly) {
    const firstBody = sections.find((s) => s.matter === 'body');
    sections = firstBody ? [firstBody] : [];
  }
  const anchor = (f: string) => '#' + f.replace(/\.xhtml$/, '');
  const body = sections
    .map((s) => s.html.replace(/href="(section\d+\.xhtml)"/g, (_m, f: string) => `href="${anchor(f)}"`).replace('<section ', `<section id="${s.fileName.replace(/\.xhtml$/, '')}" `))
    .join('\n');
  const { w, h } = pageSize(opts.trimSize);
  const cover = book.coverDataUrl ? '' : '';
  const title = `<section class="titlepage"><h1>${esc(book.title || 'Untitled')}</h1>${book.subtitle ? `<p class="subtitle">${esc(book.subtitle)}</p>` : ''}<p class="author">${esc(book.author || '')}</p></section>`;
  const emptyNote = sections.length ? '' : `<p style="text-align:center;color:#888;margin-top:30%">No chapters to preview yet.</p>`;
  const preview = `
@media screen {
  html { background: #8a8d94; }
  body { background: #fff; width: ${w}; min-height: ${h}; margin: 24px auto; padding: 0.75in 0.8in; box-sizing: content-box; box-shadow: 0 4px 24px rgba(0,0,0,.35); }
  .chapter { page-break-before: auto; border-top: 0; margin-top: 3em; padding-top: 0; }
  .titlepage, .copyright-page { min-height: calc(${h} - 3in); margin-bottom: 3em; border-bottom: 1px dashed #bbb; }
  .print-btn { position: fixed; right: 20px; bottom: 20px; z-index: 10; font: 600 14px system-ui, sans-serif; padding: 10px 16px; border-radius: 8px; border: 0; background: #3b82f6; color: #fff; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,.3); }
}
@media print { .print-btn { display: none; } html { background: none; } }
`;
  return `<!DOCTYPE html><html lang="${esc(book.language || 'en')}"><head><meta charset="utf-8"/><title>${esc(book.title || 'Untitled')}</title><style>${bookCss(opts, true)}${preview}</style></head><body>${cover}${title}${body}${emptyNote}${extra.printButton ? '<button class="print-btn" type="button">Print / Save as PDF</button>' : ''}</body></html>`;
}

export function openPrintPreview(book: Book, chapters: Chapter[], opts: ExportOptions): void {
  const html = buildPrintHtml(book, chapters, opts, { printButton: true });
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow pop-ups to open the print preview.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.document.querySelector<HTMLButtonElement>('.print-btn')?.addEventListener('click', () => win.print());
}
