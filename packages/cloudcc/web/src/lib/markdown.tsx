import { Fragment, type ReactNode } from 'react';

// Small, safe markdown renderer: builds React elements, never injects HTML.

function safeHref(href: string): string | undefined {
  try {
    const u = new URL(href, window.location.origin);
    if (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:') return u.href;
  } catch { /* ignore */ }
  return undefined;
}

let keySeq = 0;
const k = () => `md${keySeq++}`;

export function renderInline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  // tokens: `code`, **bold**, *italic*/_italic_, [text](url), bare urls
  const re = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\[[^\]\n]+\]\([^)\s]+\))|(\*[^*\n]+\*)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (m[1]) out.push(<code key={k()}>{t.slice(1, -1)}</code>);
    else if (m[2] || m[3]) out.push(<strong key={k()}>{renderInline(t.slice(2, -2))}</strong>);
    else if (m[4]) {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t)!;
      const href = safeHref(mm[2]);
      out.push(href ? <a key={k()} href={href} target="_blank" rel="noreferrer noopener">{renderInline(mm[1])}</a> : mm[1]);
    } else if (m[5]) out.push(<em key={k()}>{renderInline(t.slice(1, -1))}</em>);
    else if (m[6]) {
      const href = safeHref(t);
      out.push(href ? <a key={k()} href={href} target="_blank" rel="noreferrer noopener">{t}</a> : t);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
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
      const content = renderInline(h[2]);
      blocks.push(level === 1 ? <h1 key={k()}>{content}</h1> : level === 2 ? <h2 key={k()}>{content}</h2> : level === 3 ? <h3 key={k()}>{content}</h3> : <h4 key={k()}>{content}</h4>);
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      blocks.push(<blockquote key={k()}><Markdown text={q.join('\n')} /></blockquote>);
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const rows: string[][] = [];
      const split = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = split(line);
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(split(lines[i])); i++; }
      blocks.push(
        <table key={k()}><thead><tr>{head.map((c) => <th key={k()}>{renderInline(c)}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={k()}>{r.map((c) => <td key={k()}>{renderInline(c)}</td>)}</tr>)}</tbody></table>,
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
        return <li key={k()}>{task ? <><input type="checkbox" readOnly checked={task[1] !== ' '} style={{ marginRight: 6 }} />{renderInline(task[2])}</> : renderInline(it)}</li>;
      });
      blocks.push(ordered ? <ol key={k()}>{lis}</ol> : <ul key={k()}>{lis}</ul>);
      continue;
    }
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) { blocks.push(<hr key={k()} style={{ border: 0, borderTop: '1px solid #26292E' }} />); i++; continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(```|~~~|#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/.test(lines[i])) { para.push(lines[i]); i++; }
    if (!para.length) { para.push(lines[i]); i++; }
    blocks.push(<p key={k()}>{para.map((l, idx) => <Fragment key={idx}>{idx > 0 && <br />}{renderInline(l)}</Fragment>)}</p>);
  }
  return <div className="md">{blocks}</div>;
}
