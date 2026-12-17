import { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon } from 'lucide-react';
import type { LocalFileResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { formatBytes } from '../lib/format';
import { FloatBox } from './FloatBox';
import { cx, Spinner } from './ui';

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/i;

/** The file path inside a link target or a mention: an absolute path, ~/…, or file://. Line suffixes (:12:4) are dropped. */
export function localPathOf(href: string): string | undefined {
  let p = href.trim();
  if (p.startsWith('file://')) { try { p = decodeURIComponent(new URL(p).pathname); } catch { return undefined; } }
  else if (p.startsWith('/') && !p.startsWith('//')) { try { p = decodeURIComponent(p); } catch { /* keep as written */ } }
  else if (!p.startsWith('~/')) return undefined;
  return p.replace(/#.*$/, '').replace(/:\d+(?::\d+)?$/, '');
}

export const isImagePath = (p: string) => IMAGE_EXT.test(p);
const rawUrl = (p: string) => '/api/local-file' + qs({ path: p, raw: '1' });
const baseName = (p: string) => p.split('/').filter(Boolean).pop() ?? p;

// One viewer for the whole app. Messages re-render (and remount their markdown) while Claude
// streams, so the open file lives here rather than in the link that opened it.
let openPath: string | null = null;
const listeners = new Set<(p: string | null) => void>();
export function openLocalFile(p: string | null) { openPath = p; for (const l of listeners) l(p); }

/** Mount once: shows the viewer for the file a message link opened. */
export function LocalFileHost() {
  const [p, setP] = useState(openPath);
  useEffect(() => { listeners.add(setP); return () => { listeners.delete(setP); }; }, []);
  return p ? <LocalFileViewer key={p} path={p} onClose={() => openLocalFile(null)} /> : null;
}

// images that failed to load, so a re-render does not try (and flash) them again
const broken = new Set<string>();

/** A local image shown inline as a thumbnail; a click opens it large. */
export function LocalImage({ path, alt }: { path: string; alt?: string }) {
  const [bad, setBad] = useState(() => broken.has(path));
  if (bad) return <LocalFileLink path={path}>{alt || path}</LocalFileLink>;
  return (
    <button type="button" onClick={() => openLocalFile(path)} title={path}
      className="inline-block align-top my-1 p-0 border border-line2 rounded-lg overflow-hidden bg-deep hover:border-line3 cursor-zoom-in max-w-full">
      <img src={rawUrl(path)} alt={alt || baseName(path)} loading="lazy" onError={() => { broken.add(path); setBad(true); }} className="block max-h-[200px] max-w-full object-contain" />
    </button>
  );
}

/** A local file mentioned in a message: opens a viewer instead of navigating. */
export function LocalFileLink({ path, children, code }: { path: string; children: React.ReactNode; code?: boolean }) {
  return (
    <button type="button" onClick={() => openLocalFile(path)} title={path}
      className={cx('inline p-0 m-0 border-0 bg-transparent text-accent hover:underline cursor-pointer text-left [font:inherit] break-all', code && 'font-mono text-[.88em]')}>
      {children}
    </button>
  );
}

export function LocalFileViewer({ path, onClose }: { path: string; onClose: () => void }) {
  const image = isImagePath(path) && !/\.svg$/i.test(path);
  const [file, setFile] = useState<LocalFileResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [imgErr, setImgErr] = useState(false);
  useEffect(() => {
    if (image) return;
    api.get<LocalFileResponse>('/api/local-file' + qs({ path })).then(setFile).catch((e) => setErr(errMsg(e)));
  }, [path, image]);

  const title = (
    <span className="flex items-center gap-2 min-w-0">
      {image ? <ImageIcon size={15} className="text-muted shrink-0" /> : <FileText size={15} className="text-muted shrink-0" />}
      <span className="truncate">{baseName(path)}</span>
    </span>
  );
  let body: React.ReactNode;
  if (image) {
    body = imgErr
      ? <div className="p-6 text-[13.5px] text-del">This image could not be loaded. It may not exist, or it is too large.</div>
      : <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3 bg-deep"><img src={rawUrl(path)} alt={baseName(path)} onError={() => setImgErr(true)} className="max-w-full max-h-[72dvh] object-contain" /></div>;
  } else if (err) body = <div className="p-6 text-[13.5px] text-del">{err}</div>;
  else if (!file) body = <div className="p-6 flex items-center gap-2 text-muted text-[13.5px]"><Spinner size={14} />Loading…</div>;
  else if (file.binary && file.mediaType.startsWith('image/')) body = <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3 bg-deep"><img src={rawUrl(path)} alt={baseName(path)} className="max-w-full max-h-[72dvh] object-contain" /></div>;
  else if (file.binary) body = <div className="p-6 text-[13.5px] text-muted">This is a binary file ({formatBytes(file.size)}), so there is nothing to show here.</div>;
  else body = (
    <div className="flex-1 min-h-0 overflow-auto bg-deep">
      <pre className="m-0 p-3.5 font-mono text-[12.5px] leading-relaxed text-soft whitespace-pre">{file.content}</pre>
      {file.truncated && <div className="px-3.5 pb-3 text-[12px] text-muted">Showing the first {formatBytes(file.content.length)} of {formatBytes(file.size)}.</div>}
    </div>
  );

  return (
    <FloatBox title={title} onClose={onClose} place="center" width={image ? 1000 : 900} tall
      footer={<div className="font-mono text-[12px] text-muted truncate" title={path}>{path}</div>}>
      {body}
    </FloatBox>
  );
}
