import { lazy, Suspense, type ComponentProps } from 'react';
import { Spinner } from './ui';

const FilesViewLazy = lazy(() => import('./FilesView').then((m) => ({ default: m.FilesView })));
const TerminalViewLazy = lazy(() => import('./TerminalView').then((m) => ({ default: m.TerminalView })));

const Fallback = () => <div className="p-6"><Spinner /></div>;

export function FilesView(props: ComponentProps<typeof FilesViewLazy>) {
  return <Suspense fallback={<Fallback />}><FilesViewLazy {...props} /></Suspense>;
}
export function TerminalView(props: ComponentProps<typeof TerminalViewLazy>) {
  return <Suspense fallback={<Fallback />}><TerminalViewLazy {...props} /></Suspense>;
}
