import { lazy, Suspense, type ComponentProps } from 'react';
import { Spinner } from './ui';

const FilesViewLazy = lazy(() => import('./FilesView').then((m) => ({ default: m.FilesView })));
const ShellViewLazy = lazy(() => import('./ShellView').then((m) => ({ default: m.ShellView })));

const Fallback = () => <div className="p-6"><Spinner /></div>;

export function FilesView(props: ComponentProps<typeof FilesViewLazy>) {
  return <Suspense fallback={<Fallback />}><FilesViewLazy {...props} /></Suspense>;
}
export function ShellView(props: ComponentProps<typeof ShellViewLazy>) {
  return <Suspense fallback={<Fallback />}><ShellViewLazy {...props} /></Suspense>;
}
