// ProseMirror JSON -> XHTML-safe HTML / Markdown.

/** Only ordinary web and mail links are exported. A shared backup could contain a script link. */
function safeHref(href: unknown): string {
  const h = String(href ?? '').trim();
  return /^(https?:|mailto:)/i.test(h) ? h : '';
}

export function esc(s: string): string {
  // Strip characters that are illegal in XML 1.0 so EPUB XHTML stays well-formed.
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function textHtml(n: any): string {
  let out = esc(String(n.text ?? ''));
  const marks: any[] = Array.isArray(n.marks) ? n.marks : [];
  for (const m of marks) {
    switch (m.type) {
      case 'bold': out = `<strong>${out}</strong>`; break;
      case 'italic': out = `<em>${out}</em>`; break;
      case 'underline': out = `<u>${out}</u>`; break;
      case 'strike': out = `<s>${out}</s>`; break;
      case 'code': out = `<code>${out}</code>`; break;
      case 'highlight': out = `<mark>${out}</mark>`; break;
      case 'link': { const href = safeHref(m.attrs?.href); if (href) out = `<a href="${esc(href)}">${out}</a>`; break; }
    }
  }
  return out;
}

function children(n: any): string {
  return Array.isArray(n?.content) ? n.content.map(node).join('') : '';
}

function alignStyle(n: any): string {
  const a = n?.attrs?.textAlign;
  return a && a !== 'left' ? ` style="text-align:${esc(String(a))}"` : '';
}

function node(n: any): string {
  if (!n || typeof n !== 'object') return '';
  switch (n.type) {
    case 'doc': return children(n);
    case 'text': return textHtml(n);
    case 'paragraph': return `<p${alignStyle(n)}>${children(n)}</p>`;
    case 'heading': {
      const l = Math.min(3, Math.max(1, Number(n.attrs?.level) || 1));
      // Chapter title is h1; shift body headings down one level.
      const tag = `h${Math.min(6, l + 1)}`;
      return `<${tag}${alignStyle(n)}>${children(n)}</${tag}>`;
    }
    case 'hardBreak': return '<br/>';
    case 'bulletList': return `<ul>${children(n)}</ul>`;
    case 'orderedList': return `<ol>${children(n)}</ol>`;
    case 'listItem': return `<li>${children(n)}</li>`;
    case 'blockquote': return `<blockquote>${children(n)}</blockquote>`;
    case 'codeBlock': return `<pre><code>${esc(plain(n))}</code></pre>`;
    case 'image': {
      const src = n.attrs?.src;
      if (!src) return '';
      return `<img src="${esc(String(src))}" alt="${esc(String(n.attrs?.alt ?? ''))}"/>`;
    }
    case 'sceneBreak': return '<hr class="scene-break"/>';
    case 'horizontalRule': return '<hr/>';
    default: return children(n);
  }
}

function plain(n: any): string {
  if (!n) return '';
  if (n.type === 'text') return String(n.text ?? '');
  if (n.type === 'hardBreak') return '\n';
  return Array.isArray(n.content) ? n.content.map(plain).join('') : '';
}

export function docToHtml(doc: unknown): string {
  return node(doc);
}

/** True when a doc has no text and no images/scene breaks. */
export function isDocEmpty(doc: unknown): boolean {
  const walk = (n: any): boolean => {
    if (!n) return false;
    if (n.type === 'text' && String(n.text ?? '').trim()) return true;
    if (n.type === 'image' || n.type === 'sceneBreak' || n.type === 'horizontalRule') return true;
    return Array.isArray(n.content) && n.content.some(walk);
  };
  return !walk(doc);
}

function inlineMd(n: any): string {
  if (!n) return '';
  if (n.type === 'hardBreak') return '  \n';
  if (n.type === 'text') {
    let t = String(n.text ?? '');
    const marks: any[] = n.marks ?? [];
    const lead = t.match(/^\s*/)![0];
    const trail = t.match(/\s*$/)![0];
    let core = t.trim();
    if (!core) return t;
    for (const m of marks) {
      if (m.type === 'code') core = '`' + core + '`';
      else if (m.type === 'bold') core = `**${core}**`;
      else if (m.type === 'italic') core = `*${core}*`;
      else if (m.type === 'strike') core = `~~${core}~~`;
      else if (m.type === 'highlight') core = `==${core}==`;
      else if (m.type === 'link') { const href = safeHref(m.attrs?.href); if (href) core = `[${core}](${href})`; }
    }
    return lead + core + trail;
  }
  return Array.isArray(n.content) ? n.content.map(inlineMd).join('') : '';
}

function blockMd(n: any, indent = ''): string {
  if (!n) return '';
  switch (n.type) {
    case 'doc': return (n.content ?? []).map((c: any) => blockMd(c)).filter(Boolean).join('\n\n');
    case 'paragraph': return indent + inlineMd(n);
    case 'heading': return '#'.repeat(Math.min(6, (Number(n.attrs?.level) || 1) + 2)) + ' ' + inlineMd(n);
    case 'blockquote': return (n.content ?? []).map((c: any) => blockMd(c)).join('\n\n').split('\n').map((l: string) => '> ' + l).join('\n');
    case 'codeBlock': return '```\n' + plain(n) + '\n```';
    case 'bulletList':
    case 'orderedList':
      return (n.content ?? []).map((li: any, i: number) => {
        const marker = n.type === 'bulletList' ? '-' : `${i + 1}.`;
        const inner = (li.content ?? []).map((c: any) => blockMd(c)).join('\n').split('\n');
        return indent + marker + ' ' + inner[0] + inner.slice(1).map((l: string) => '\n' + indent + '   ' + l).join('');
      }).join('\n');
    case 'image': return n.attrs?.src ? `![${n.attrs?.alt ?? ''}](${String(n.attrs.src).startsWith('data:') ? 'embedded-image' : n.attrs.src})` : '';
    case 'sceneBreak': return '* * *';
    case 'horizontalRule': return '---';
    default: return Array.isArray(n.content) ? n.content.map((c: any) => blockMd(c)).join('\n\n') : inlineMd(n);
  }
}

export function docToMarkdown(doc: unknown): string {
  return blockMd(doc).trim();
}
