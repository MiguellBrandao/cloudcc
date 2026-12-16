import { languages } from '@codemirror/language-data';

export type LoadedLanguage = Awaited<ReturnType<(typeof languages)[number]['load']>>;

export async function languageFor(path: string): Promise<LoadedLanguage | null> {
  const name = path.split('/').pop() || path;
  const lower = name.toLowerCase();
  const desc = languages.find((l) => l.filename?.test(name)) ||
    languages.find((l) => l.extensions.some((ext) => lower.endsWith('.' + ext.toLowerCase())));
  if (!desc) return null;
  try { return await desc.load(); } catch { return null; }
}
