import type { ExportOptions } from './assemble';

const PAGE: Record<ExportOptions['trimSize'], string> = {
  '5x8': '5in 8in',
  '5.5x8.5': '5.5in 8.5in',
  '6x9': '6in 9in',
  a5: '148mm 210mm',
};

export function pageSize(t: ExportOptions['trimSize']): { w: string; h: string } {
  const [w, h] = PAGE[t].split(' ');
  return { w, h };
}

export function bookCss(opts: ExportOptions, forPrint: boolean): string {
  const t = opts.template;
  const serif = t === 'modern' ? "'Helvetica Neue', Helvetica, Arial, sans-serif" : t === 'romance' ? "'Crimson Pro', Georgia, 'Times New Roman', serif" : "'Crimson Pro', Georgia, 'Times New Roman', serif";
  const heading = t === 'modern' ? "'Helvetica Neue', Helvetica, Arial, sans-serif" : t === 'romance' ? "'Snell Roundhand', 'Apple Chancery', 'Brush Script MT', 'Palatino Linotype', Georgia, cursive" : "Georgia, 'Times New Roman', serif";
  const sceneContent = opts.sceneBreakStyle === 'asterisks' ? '"* * *"' : opts.sceneBreakStyle === 'ornament' ? '"\\2767"' : '""';
  const sceneSpace = opts.sceneBreakStyle === 'blank' ? '1.6em' : '0.9em';
  const indent = t === 'modern' ? '0' : '1.4em';
  const pgap = t === 'modern' ? '0.8em' : '0';
  const sizeUnit = forPrint ? 'pt' : '%';
  const baseSize = forPrint ? `${opts.fontSize}pt` : `${Math.round((opts.fontSize / 11) * 100)}%`;
  void sizeUnit;

  let css = `
html { font-size: ${baseSize}; }
body { font-family: ${serif}; line-height: 1.45; margin: 0; padding: 0; color: #111; text-align: ${t === 'modern' ? 'left' : 'justify'}; hyphens: auto; -webkit-hyphens: auto; orphans: 2; widows: 2; }
p { margin: 0 0 ${pgap}; text-indent: ${indent}; }
.chapter-number + .chapter-title, header + p, header + * , hr.scene-break + p, blockquote p, li p { text-indent: 0; }
header { margin: 3em 0 2em; page-break-after: avoid; break-after: avoid; }
.chapter-number { text-indent: 0; margin: 0 0 0.6em; }
.chapter-title { font-family: ${heading}; font-weight: normal; margin: 0; page-break-after: avoid; }
.chapter-subtitle { text-indent: 0; font-style: italic; margin: 0.6em 0 0; }
h2, h3, h4 { font-family: ${heading}; page-break-after: avoid; break-after: avoid; text-indent: 0; margin: 1.6em 0 0.6em; }
h2 { font-size: 1.3em; } h3 { font-size: 1.15em; } h4 { font-size: 1em; font-style: italic; }
blockquote { margin: 1em 1.6em; font-style: italic; }
ul, ol { margin: 0.8em 0; padding-left: 1.8em; }
pre { font-family: ui-monospace, Menlo, monospace; font-size: 0.85em; white-space: pre-wrap; background: #f3f3f1; padding: 0.6em; text-align: left; }
code { font-family: ui-monospace, Menlo, monospace; font-size: 0.9em; }
mark { background: #fff3a3; }
a { color: inherit; }
img { max-width: 100%; height: auto; display: block; margin: 1em auto; page-break-inside: avoid; }
hr.scene-break { border: none; height: auto; margin: ${sceneSpace} 0; text-align: center; page-break-after: avoid; }
hr.scene-break::before { content: ${sceneContent}; display: block; text-align: center; letter-spacing: ${opts.sceneBreakStyle === 'asterisks' ? '0.3em' : '0'}; font-size: ${opts.sceneBreakStyle === 'ornament' ? '1.3em' : '1em'}; }
hr:not(.scene-break) { border: none; border-top: 1px solid #999; margin: 1.5em 25%; }
.kind-toc nav ol { list-style: none; padding: 0; }
.kind-toc nav li { margin: 0.4em 0; }
.kind-toc nav a { text-decoration: none; }
.kind-copyright { font-size: 0.8em; text-align: left; margin-top: 4em; }
.kind-copyright p { text-indent: 0; margin-bottom: 0.8em; }
.kind-dedication, .kind-epigraph { text-align: center; font-style: italic; margin-top: 6em; }
.kind-dedication p, .kind-epigraph p { text-indent: 0; }
.kind-dedication header, .kind-epigraph header { display: none; }
.titlepage { text-align: center; padding-top: 25%; }
.titlepage h1 { font-family: ${heading}; font-weight: normal; font-size: 2.4em; margin: 0 0 0.3em; }
.titlepage .subtitle { font-style: italic; font-size: 1.2em; margin: 0 0 3em; text-indent: 0; }
.titlepage .author { letter-spacing: 0.15em; text-transform: uppercase; text-indent: 0; }
`;

  // Template specifics
  if (t === 'classic') {
    css += `
.chapter-number { text-align: center; font-variant: small-caps; letter-spacing: 0.12em; font-size: 0.95em; }
.chapter-title { text-align: center; font-size: 1.7em; }
.chapter-subtitle { text-align: center; }
`;
  } else if (t === 'modern') {
    css += `
header { margin: 2.5em 0 2em; }
.chapter-number { text-align: left; font-size: 3.2em; font-weight: 700; line-height: 1; color: #333; }
.chapter-title { text-align: left; font-size: 1.6em; font-weight: 600; }
.chapter-subtitle { text-align: left; font-style: normal; color: #555; }
.titlepage { text-align: left; }
`;
  } else {
    css += `
.chapter-number { text-align: center; font-style: italic; letter-spacing: 0.05em; font-size: 1.05em; }
.chapter-title { text-align: center; font-style: italic; font-size: 2.1em; line-height: 1.15; }
.chapter-title::after { content: "\\2767"; display: block; font-size: 0.6em; margin-top: 0.5em; font-style: normal; }
.chapter-subtitle { text-align: center; }
`;
  }

  if (opts.dropCaps) {
    css += `
section.kind-chapter > header + p::first-letter, section.kind-prologue > header + p::first-letter {
  float: left; font-size: 3.2em; line-height: 0.85; padding: 0.06em 0.08em 0 0; font-family: ${heading};
}
`;
  }

  if (forPrint) {
    const { w, h } = pageSize(opts.trimSize);
    css += `
@page { size: ${w} ${h}; margin: 0.75in 0.7in 0.85in 0.7in; }
@page :left { margin-left: 0.7in; margin-right: 0.95in; }
@page :right { margin-left: 0.95in; margin-right: 0.7in; }
.chapter { page-break-before: always; break-before: page; }
.titlepage, .copyright-page { page-break-after: always; break-after: page; }
.titlepage { page-break-before: auto; }
.chapter.kind-toc { page-break-before: always; }
`;
  } else {
    css += `.chapter { margin-top: 0; } section.chapter { page-break-before: always; }\n`;
  }
  return css;
}
