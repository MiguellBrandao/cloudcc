import { Fragment, type ReactNode } from 'react';
import { isImagePath, LocalFileLink, LocalImage, localPathOf } from '../components/LocalFile';

// Small, safe markdown renderer: builds React elements, never injects HTML.

/** Only absolute web links leave the app; a relative target would navigate the app itself. */
function safeHref(href: string): string | undefined {
  try {
    const u = new URL(href);
    if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:') return u.href;
  } catch { /* not an absolute URL */ }
  return undefined;
}

// A bare absolute path to a file, like /Users/me/shot.png or ~/notes.md:12
const BARE_PATH = /^~?\/(?:[\w.@+-]+\/)+[\w.@+-]+\.[A-Za-z0-9]{1,8}(?::\d+(?::\d+)?)?$/;

/** Images already shown in this message: a second mention of the same file is a link. */
type Ctx = { shown: Set<string>; images: string[] };

let keySeq = 0;
const k = () => `md${keySeq++}`;

function localImage(path: string, alt: string, ctx: Ctx): ReactNode {
  if (ctx.shown.has(path)) return <LocalFileLink key={k()} path={path}>{alt || path}</LocalFileLink>;
  ctx.shown.add(path);
  // every image chip of the message shares the same list, so the lightbox can step through them
  ctx.images.push(path);
  return <LocalImage key={k()} path={path} alt={alt} group={ctx.images} />;
}

export function renderInline(text: string, ctx: Ctx = { shown: new Set(), images: [] }): ReactNode[] {
  const out: ReactNode[] = [];
  // tokens: ![alt](src), `code`, **bold**, *italic*/_italic_, [text](url), bare urls, bare absolute file paths
  const re = /(!\[[^\]\n]*\]\([^)\s]+\))|(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\[[^\]\n]+\]\([^)\s]+\))|(\*[^*\n]+\*)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|((?<![\w/.:~])~?\/(?:[\w.@+-]+\/)+[\w.@+-]+\.[A-Za-z0-9]{1,8}(?::\d+(?::\d+)?)?(?![\w/]))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (m[1]) {
      const mm = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(t)!;
      const local = localPathOf(mm[2]);
      const href = safeHref(mm[2]);
      // web images stay links: loading them would tell another site the page was opened
      out.push(local ? localImage(local, mm[1], ctx) : href ? <a key={k()} href={href} target="_blank" rel="noreferrer noopener">{mm[1] || href}</a> : mm[1]);
    } else if (m[2]) {
      const inner = t.slice(1, -1);
      const local = BARE_PATH.test(inner.trim()) ? localPathOf(inner.trim()) : undefined;
      out.push(local ? <LocalFileLink key={k()} path={local} code>{inner}</LocalFileLink> : <code key={k()}>{inner}</code>);
    } else if (m[3] || m[4]) out.push(<strong key={k()}>{renderInline(t.slice(2, -2), ctx)}</strong>);
    else if (m[5]) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t)!;
      const local = localPathOf(mm[2]);
      const href = safeHref(mm[2]);
      out.push(local ? <LocalFileLink key={k()} path={local}>{renderInline(mm[1], ctx)}</LocalFileLink>
        : href ? <a key={k()} href={href} target="_blank" rel="noreferrer noopener">{renderInline(mm[1], ctx)}</a> : mm[1]);
    } else if (m[6]) out.push(<em key={k()}>{renderInline(t.slice(1, -1), ctx)}</em>);
    else if (m[7]) {
      const href = safeHref(t);
      out.push(href ? <a key={k()} href={href} target="_blank" rel="noreferrer noopener">{t}</a> : t);
    } else if (m[8]) {
      const local = localPathOf(t)!;
      out.push(isImagePath(local) ? localImage(local, '', ctx) : <LocalFileLink key={k()} path={local}>{t}</LocalFileLink>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text, ctx: outer }: { text: string; ctx?: Ctx }) {
  const ctx: Ctx = outer ?? { shown: new Set(), images: [] };
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = /^\s*(```|~~~)(.*)$/.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) { code.push(lines[i]); i++; }
      i++;
      blocks.push(<pre key={k()}><code>{code.join('\n')}</code></pre>);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const level = Math.min(h[1].length, 4);
      const content = renderInline(h[2], ctx);
      blocks.push(level === 1 ? <h1 key={k()}>{content}</h1> : level === 2 ? <h2 key={k()}>{content}</h2> : level === 3 ? <h3 key={k()}>{content}</h3> : <h4 key={k()}>{content}</h4>);
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      blocks.push(<blockquote key={k()}><Markdown text={q.join('\n')} ctx={ctx} /></blockquote>);
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const rows: string[][] = [];
      const split = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = split(line);
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(split(lines[i])); i++; }
      blocks.push(
        <table key={k()}><thead><tr>{head.map((c) => <th key={k()}>{renderInline(c, ctx)}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={k()}>{r.map((c) => <td key={k()}>{renderInline(c, ctx)}</td>)}</tr>)}</tbody></table>,
      );
      continue;
    }
    const ul = /^\s*[-*+]\s+(.*)$/;
    const ol = /^\s*\d+[.)]\s+(.*)$/;
    if (ul.test(line) || ol.test(line)) {
      const ordered = ol.test(line) && !ul.test(line);
      const re = ordered ? ol : ul;
      const items: string[] = [];
      while (i < lines.length && (re.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const m = re.exec(lines[i]);
        if (m) items.push(m[1]); else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const lis = items.map((it) => {
        const task = /^\[( |x|X)\]\s+(.*)$/.exec(it);
        return <li key={k()}>{task ? <><input type="checkbox" readOnly checked={task[1] !== ' '} style={{ marginRight: 6 }} />{renderInline(task[2], ctx)}</> : renderInline(it, ctx)}</li>;
      });
      blocks.push(ordered ? <ol key={k()}>{lis}</ol> : <ul key={k()}>{lis}</ul>);
      continue;
    }
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) { blocks.push(<hr key={k()} style={{ border: 0, borderTop: '1px solid #26292E' }} />); i++; continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(```|~~~|#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/.test(lines[i])) { para.push(lines[i]); i++; }
    if (!para.length) { para.push(lines[i]); i++; }
    blocks.push(<p key={k()}>{para.map((l, idx) => <Fragment key={idx}>{idx > 0 && <br />}{renderInline(l, ctx)}</Fragment>)}</p>);
  }
  return <div className="md">{blocks}</div>;
}
