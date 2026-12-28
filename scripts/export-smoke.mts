import { exportEpub } from '../src/export/epub.ts';
import { exportDocx } from '../src/export/docxExport.ts';
import { DEFAULT_OPTIONS } from '../src/export/assemble.ts';
import JSZip from 'jszip';
import { writeFileSync } from 'node:fs';

const t = Date.now();
const book: any = { id: 'b1', title: 'Fantasy & "Adventure" <Test>', author: 'Test Author', language: 'en', createdAt: t, updatedAt: t, dailyGoal: 0, projectGoal: 0 };
const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const chapters: any[] = [
  { id: 'c0', bookId: 'b1', kind: 'copyright', matter: 'front', title: 'Copyright', content: { type: 'doc', content: [{ type: 'paragraph' }] }, wordCount: 0, order: 0, createdAt: t, updatedAt: t },
  { id: 'c1', bookId: 'b1', kind: 'toc', matter: 'front', title: 'Table of Contents', content: { type: 'doc', content: [] }, wordCount: 0, order: 1, createdAt: t, updatedAt: t },
  { id: 'c2', bookId: 'b1', kind: 'chapter', matter: 'body', title: 'The Gates', subtitle: 'In which it rains', content: { type: 'doc', content: [para('The rain & the <wall>.'), { type: 'paragraph', content: [{ type: 'text', text: 'Bold', marks: [{ type: 'bold' }] }, { type: 'text', text: ' and ' }, { type: 'text', text: 'italic', marks: [{ type: 'italic' }] }] }, { type: 'sceneBreak' }, para('After the break.'), { type: 'image', attrs: { src: tinyPng, alt: 'dot' } }, { type: 'bulletList', content: [{ type: 'listItem', content: [para('one')] }, { type: 'listItem', content: [para('two')] }] }, { type: 'blockquote', content: [para('quoted')] }] }, wordCount: 10, order: 0, createdAt: t, updatedAt: t },
  { id: 'c3', bookId: 'b1', kind: 'chapter', matter: 'body', title: 'The King', content: { type: 'doc', content: [para('Across the city.')] }, wordCount: 3, order: 1, createdAt: t, updatedAt: t },
  { id: 'c4', bookId: 'b1', kind: 'about-the-author', matter: 'back', title: 'About the Author', content: { type: 'doc', content: [para('She writes.')] }, wordCount: 2, order: 0, createdAt: t, updatedAt: t },
];

const blob = await exportEpub(book, chapters, DEFAULT_OPTIONS);
const buf = Buffer.from(await blob.arrayBuffer());
writeFileSync('scripts/out.epub', buf);
const zip = await JSZip.loadAsync(buf);
const names = Object.keys(zip.files);
console.log('files:', names.join(', '));
console.log('first entry is mimetype:', names[0] === 'mimetype', '| raw header has mimetype at offset 30:', buf.subarray(30, 38).toString() === 'mimetype');
const opf = await zip.file('OEBPS/content.opf')!.async('string');
console.log('--- content.opf ---\n' + opf.slice(0, 1800));
const nav = await zip.file('OEBPS/nav.xhtml')!.async('string');
console.log('--- nav.xhtml ---\n' + nav.slice(0, 900));
const ch = names.filter(n => /OEBPS\/.*\.xhtml$/.test(n) && !/nav|title/.test(n))[0];
console.log('--- ' + ch + ' ---\n' + (await zip.file(ch)!.async('string')).slice(0, 1400));

const docx = await exportDocx(book, chapters, DEFAULT_OPTIONS);
writeFileSync('scripts/out.docx', Buffer.from(await docx.arrayBuffer()));
console.log('docx bytes:', docx.size);

// Fail loudly, so a broken export stops the build.
const problems: string[] = [];
if (names[0] !== 'mimetype') problems.push('mimetype must be the first file in the EPUB');
for (const f of ['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/toc.ncx']) if (!zip.file(f)) problems.push(`missing ${f}`);
if (!opf.includes('Fantasy &amp; &quot;Adventure&quot; &lt;Test&gt;')) problems.push('the title is not escaped');
for (const m of opf.matchAll(/<item [^>]*href="([^"]+)"/g)) if (!zip.file(`OEBPS/${m[1]}`)) problems.push(`listed but missing: ${m[1]}`);
if (docx.size < 5000) problems.push('the Word file looks empty');
if (problems.length) { console.error('FAILED\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('Export OK');
