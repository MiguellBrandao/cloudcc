import { isDesktopApp } from '../lib/desktop';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, FileText, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import type { LocalFileResponse } from '@shared/api';
import { api, errMsg, qs } from '../lib/api';
import { formatBytes } from '../lib/format';
import { useTranslation } from 'react-i18next';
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

/** One image in the lightbox: a local file (path) or an image sent with a message (data URL). */
export interface LightboxImage { src: string; name: string; path?: string }

type Viewer = { kind: 'file'; path: string } | { kind: 'images'; items: LightboxImage[]; index: number };

// One viewer for the whole app. Messages re-render (and remount their markdown) while Claude
// streams, so the open file lives here rather than in the link that opened it.
let current: Viewer | null = null;
const listeners = new Set<(v: Viewer | null) => void>();
function setViewer(v: Viewer | null) { current = v; for (const l of listeners) l(v); }

/** Opens a local file: images in the lightbox, anything else in the text viewer. `group` = the other images of the same message. */
export function openLocalFile(p: string | null, group?: string[]) {
  if (!p) return setViewer(null);
  if (isImagePath(p) && !/\.svg$/i.test(p)) {
    const paths = group?.length && group.includes(p) ? [...new Set(group)].filter((x) => !/\.svg$/i.test(x)) : [p];
    return setViewer({ kind: 'images', items: paths.map((x) => ({ src: rawUrl(x), name: baseName(x), path: x })), index: Math.max(0, paths.indexOf(p)) });
  }
  setViewer({ kind: 'file', path: p });
}
/** Opens images in the lightbox, starting at `index`. */
export function openImages(items: LightboxImage[], index = 0) { if (items.length) setViewer({ kind: 'images', items, index }); }

/** Mount once: shows the viewer for the file a message link opened. */
export function LocalFileHost() {
  const [v, setV] = useState(current);
  useEffect(() => { listeners.add(setV); return () => { listeners.delete(setV); }; }, []);
  if (!v) return null;
  if (v.kind === 'images') return <Lightbox items={v.items} start={v.index} onClose={() => setViewer(null)} />;
  return <LocalFileViewer key={v.path} path={v.path} onClose={() => setViewer(null)} />;
}

// images that failed to load, so a re-render does not try (and flash) them again
const broken = new Set<string>();

/** A local image named in a message: a small chip with a thumbnail; a click opens the lightbox. */
export function LocalImage({ path, alt, group }: { path: string; alt?: string; group?: string[] }) {
  const [bad, setBad] = useState(() => broken.has(path));
  if (bad) return <LocalFileLink path={path}>{alt || path}</LocalFileLink>;
  return (
    <button type="button" onClick={() => openLocalFile(path, group)} title={path}
      className="inline-flex items-center gap-2 align-middle my-0.5 mx-0.5 pl-1 pr-2.5 h-8 max-w-[280px] rounded-lg border border-line2 bg-surface hover:border-line3 hover:bg-hover text-soft text-[12.5px] font-sans cursor-zoom-in">
      <img src={rawUrl(path)} alt={alt || baseName(path)} loading="lazy" onError={() => { broken.add(path); setBad(true); }} className="w-6 h-6 rounded-[5px] object-cover bg-deep shrink-0" />
      <span className="truncate">{alt || baseName(path)}</span>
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

/** Raster types only: a blob document of another type (SVG, HTML) would run its script in CloudCC's origin. */
const RASTER = /^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=]*)$/;

/** Opens an image in a new tab at full size. Data URLs become blob URLs, since browsers block top-level data: navigation. */
function canOpenFullSize(src: string) {
  if (!src.startsWith('data:')) return true;
  // the desktop app opens no blob: windows (they would share its origin): the viewer already shows the full image
  return RASTER.test(src) && !isDesktopApp();
}

async function openFullSize(src: string) {
  if (!src.startsWith('data:')) { window.open(src, '_blank', 'noopener'); return; }
  const m = RASTER.exec(src);
  if (!m) return;
  // decode by hand instead of fetch(data:), and type the blob ourselves: never trust the type a data URL claims
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: m[1] }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Full-screen image viewer: dark backdrop, the image alone in the middle, name and path on top. */
export function Lightbox({ items, start, onClose }: { items: LightboxImage[]; start: number; onClose: () => void }) {
  const { t } = useTranslation(['files', 'common']);
  const [i, setI] = useState(Math.min(Math.max(0, start), items.length - 1));
  const [bad, setBad] = useState<Set<number>>(new Set());
  const many = items.length > 1;
  const go = (d: number) => setI((x) => (x + d + items.length) % items.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      else if (many && e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (many && e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const it = items[i];
  const iconBtn = 'w-10 h-10 rounded-full inline-flex items-center justify-center border-0 bg-white/10 text-white/85 hover:bg-white/20 hover:text-white';
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={it.name} className="fixed inset-0 z-[90] bg-black/90 flex flex-col select-none"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative shrink-0 flex items-start justify-center px-28 pt-4 pb-3 pointer-events-none max-[600px]:px-4 max-[600px]:pt-16">
        <div className="text-center min-w-0 pointer-events-auto">
          <div className="text-[14px] font-medium text-white truncate">{it.name}{many && <span className="text-white/50 font-normal"> · {t('viewer.position', { index: i + 1, total: items.length })}</span>}</div>
          <div className={cx('text-[12px] text-white/55 truncate mt-0.5', it.path && 'font-mono')} title={it.path}>{it.path ?? t('viewer.attached')}</div>
        </div>
        <div className="absolute right-3 top-3 flex gap-2 pointer-events-auto">
          {canOpenFullSize(it.src) && <button type="button" aria-label={t('viewer.openFullSize')} title={t('viewer.openFullSizeTitle')} onClick={() => void openFullSize(it.src)} className={iconBtn}><Maximize2 size={17} /></button>}
          <button type="button" aria-label={t('common:actions.close')} title={t('viewer.closeEsc')} onClick={onClose} className={iconBtn}><X size={19} /></button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center px-4 pb-6 min-[700px]:px-20" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        {bad.has(i)
          ? <div className="text-[14px] text-white/70">{t('viewer.imageFailed')}</div>
          : <img key={it.src} src={it.src} alt={it.name} onError={() => setBad((b) => new Set(b).add(i))} className="max-w-full max-h-full object-contain rounded-md shadow-[0_10px_40px_rgba(0,0,0,.6)]" />}
      </div>
      {many && (
        <>
          <button type="button" aria-label={t('viewer.previousImage')} onClick={() => go(-1)} className={cx(iconBtn, 'absolute left-4 top-1/2 -translate-y-1/2')}><ChevronLeft size={20} /></button>
          <button type="button" aria-label={t('viewer.nextImage')} onClick={() => go(1)} className={cx(iconBtn, 'absolute right-4 top-1/2 -translate-y-1/2')}><ChevronRight size={20} /></button>
        </>
      )}
    </div>,
    document.body,
  );
}

export function LocalFileViewer({ path, onClose }: { path: string; onClose: () => void }) {
  const { t } = useTranslation(['files', 'common']);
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
      ? <div className="p-6 text-[13.5px] text-del">{t('viewer.imageFailed')}</div>
      : <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3 bg-deep"><img src={rawUrl(path)} alt={baseName(path)} onError={() => setImgErr(true)} className="max-w-full max-h-[72dvh] object-contain" /></div>;
  } else if (err) body = <div className="p-6 text-[13.5px] text-del">{err}</div>;
  else if (!file) body = <div className="p-6 flex items-center gap-2 text-muted text-[13.5px]"><Spinner size={14} />{t('common:status.loading')}</div>;
  else if (file.binary && file.mediaType.startsWith('image/')) body = <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3 bg-deep"><img src={rawUrl(path)} alt={baseName(path)} className="max-w-full max-h-[72dvh] object-contain" /></div>;
  else if (file.binary) body = <div className="p-6 text-[13.5px] text-muted">{t('viewer.binary', { size: formatBytes(file.size) })}</div>;
  else body = (
    <div className="flex-1 min-h-0 overflow-auto bg-deep">
      <pre className="m-0 p-3.5 font-mono text-[12.5px] leading-relaxed text-soft whitespace-pre">{file.content}</pre>
      {file.truncated && <div className="px-3.5 pb-3 text-[12px] text-muted">{t('viewer.truncated', { shown: formatBytes(file.content.length), size: formatBytes(file.size) })}</div>}
    </div>
  );

  return (
    <FloatBox title={title} onClose={onClose} place="center" width={image ? 1000 : 900} tall
      footer={<div className="font-mono text-[12px] text-muted truncate" title={path}>{path}</div>}>
      {body}
    </FloatBox>
  );
}
