import JSZip from 'jszip';
import type { Book, Chapter } from '../data/types';
import { assembleBook, type ExportOptions } from './assemble';
import { bookCss } from './styles';
import { esc } from './docToHtml';

const XHTML_HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/webp': 'webp',
};

function parseDataUrl(url: string): { mime: string; data: Uint8Array } | null {
  const m = /^data:([^;,]+)((?:;[^;,]+)*),(.*)$/s.exec(url);
  if (!m) return null;
  const isB64 = /;base64/i.test(m[2]);
  try {
    if (isB64) {
      const bin = atob(m[3]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return { mime: m[1].toLowerCase(), data: arr };
    }
    return { mime: m[1].toLowerCase(), data: new TextEncoder().encode(decodeURIComponent(m[3])) };
  } catch {
    return null;
  }
}

function xhtmlPage(title: string, body: string, lang: string, bodyAttrs = ''): string {
  return `${XHTML_HEAD} lang="${esc(lang)}" xml:lang="${esc(lang)}">
<head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="styles.css"/></head>
<body${bodyAttrs}>
${body}
</body>
</html>`;
}

export async function exportEpub(book: Book, chapters: Chapter[], opts: ExportOptions): Promise<Blob> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);

  const lang = book.language || 'en';
  const sections = assembleBook(book, chapters, opts);
  const images: { href: string; mime: string; id: string }[] = [];
  let imgN = 0;

  // Extract inline images; strip those we cannot embed.
  const processHtml = (html: string): string =>
    html.replace(/<img\s+src="([^"]*)"\s+alt="([^"]*)"\s*\/>/g, (_all, src: string, alt: string) => {
      const raw = src.replace(/&amp;/g, '&');
      if (!raw.startsWith('data:')) return `<img src="${src}" alt="${alt}"/>`;
      const p = parseDataUrl(raw);
      if (!p) return '';
      const ext = MIME_EXT[p.mime] ?? 'png';
      const mime = MIME_EXT[p.mime] ? p.mime : 'image/png';
      imgN++;
      const href = `images/img${imgN}.${ext}`;
      zip.file(`OEBPS/${href}`, p.data);
      images.push({ href, mime: mime === 'image/jpg' ? 'image/jpeg' : mime, id: `img${imgN}` });
      return `<img src="${href}" alt="${alt}"/>`;
    });

  // Cover
  let coverHref = '';
  let coverMime = '';
  if (book.coverDataUrl) {
    const p = parseDataUrl(book.coverDataUrl);
    if (p) {
      const ext = MIME_EXT[p.mime] ?? 'jpg';
      coverMime = MIME_EXT[p.mime] ? (p.mime === 'image/jpg' ? 'image/jpeg' : p.mime) : 'image/jpeg';
      coverHref = `images/cover.${ext}`;
      zip.file(`OEBPS/${coverHref}`, p.data);
    }
  }

  zip.file('OEBPS/styles.css', bookCss(opts, false));

  // Title page
  zip.file('OEBPS/titlepage.xhtml', xhtmlPage(book.title || 'Untitled', `<section class="titlepage" epub:type="titlepage"><h1>${esc(book.title || 'Untitled')}</h1>${book.subtitle ? `<p class="subtitle">${esc(book.subtitle)}</p>` : ''}<p class="author">${esc(book.author || '')}</p></section>`, lang));

  for (const s of sections) {
    const type = s.matter === 'front' ? 'frontmatter' : s.matter === 'back' ? 'backmatter' : 'bodymatter';
    const html = processHtml(s.html).replace('<section class="chapter', `<section epub:type="${type}" class="chapter`);
    zip.file(`OEBPS/${s.fileName}`, xhtmlPage(s.title, html, lang));
  }

  // nav.xhtml
  const navItems = [
    `<li><a href="titlepage.xhtml">Title Page</a></li>`,
    ...sections.map((s) => `<li><a href="${s.fileName}">${esc(s.number !== undefined && opts.chapterNumbering !== 'none' ? `${s.number}. ${s.title}` : s.title)}</a></li>`),
  ].join('\n');
  const firstBody = sections.find((s) => s.matter === 'body');
  const landmarks = [
    `<li><a epub:type="titlepage" href="titlepage.xhtml">Title Page</a></li>`,
    firstBody ? `<li><a epub:type="bodymatter" href="${firstBody.fileName}">Start of Content</a></li>` : '',
  ].join('');
  zip.file('OEBPS/nav.xhtml', `${XHTML_HEAD} lang="${esc(lang)}" xml:lang="${esc(lang)}">
<head><meta charset="utf-8"/><title>Contents</title><link rel="stylesheet" type="text/css" href="styles.css"/></head>
<body>
<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>
${navItems}
</ol></nav>
<nav epub:type="landmarks" id="landmarks" hidden="hidden"><h2>Landmarks</h2><ol>${landmarks}</ol></nav>
</body>
</html>`);

  const id = `urn:uuid:${uuid()}`;

  // toc.ncx
  const ncxPoints = [{ href: 'titlepage.xhtml', title: 'Title Page' }, ...sections.map((s) => ({ href: s.fileName, title: s.title }))]
    .map((p, i) => `<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${esc(p.title)}</text></navLabel><content src="${p.href}"/></navPoint>`)
    .join('\n');
  zip.file('OEBPS/toc.ncx', `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${esc(id)}"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>
<docTitle><text>${esc(book.title || 'Untitled')}</text></docTitle>
<navMap>
${ncxPoints}
</navMap></ncx>`);

  const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const manifest = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="styles.css" media-type="text/css"/>`,
    `<item id="titlepage" href="titlepage.xhtml" media-type="application/xhtml+xml"/>`,
    ...sections.map((s, i) => `<item id="s${i + 1}" href="${s.fileName}" media-type="application/xhtml+xml"/>`),
    ...images.map((im) => `<item id="${im.id}" href="${im.href}" media-type="${im.mime}"/>`),
    coverHref ? `<item id="cover-image" href="${coverHref}" media-type="${coverMime}" properties="cover-image"/>` : '',
  ].filter(Boolean).join('\n');
  const spine = [`<itemref idref="titlepage"/>`, ...sections.map((_, i) => `<itemref idref="s${i + 1}"/>`)].join('\n');

  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${esc(lang)}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${esc(id)}</dc:identifier>
<dc:title>${esc(book.title || 'Untitled')}</dc:title>
<dc:creator>${esc(book.author || 'Unknown')}</dc:creator>
<dc:language>${esc(lang)}</dc:language>
<meta property="dcterms:modified">${modified}</meta>
${coverHref ? '<meta name="cover" content="cover-image"/>' : ''}
</metadata>
<manifest>
${manifest}
</manifest>
<spine toc="ncx">
${spine}
</spine>
</package>`);

  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE' });
}
