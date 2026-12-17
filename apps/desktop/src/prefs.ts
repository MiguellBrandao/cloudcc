// Small app preferences in userData (not CloudCC's own settings, which live in the engine).
import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';

interface Prefs {
  /** The first run turned "Open at Login" on once; after that the user's choice stands. */
  loginItemInitialized?: boolean;
  /** The bundled engine version the user said not to switch an npm-installed service to. */
  skipServiceUpdate?: string;
  /** The app version already announced as a manual download (unsigned macOS builds). */
  announcedUpdate?: string;
  /**
   * What the window connects to: CloudCC on this computer, or a CloudCC running elsewhere (its origin). Unset until
   * the user chooses on the start screen.
   */
  connection?: { mode: 'local' } | { mode: 'remote'; origin: string };
  /** Remote origins used before, most recent first. */
  recentRemotes?: string[];
}

const file = () => path.join(app.getPath('userData'), 'prefs.json');

export function getPrefs(): Prefs {
  try {
    return JSON.parse(fs.readFileSync(file(), 'utf8')) as Prefs;
  } catch {
    return {};
  }
}

export function setPrefs(patch: Partial<Prefs>) {
  const next = { ...getPrefs(), ...patch };
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(next, null, 2));
}
