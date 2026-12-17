// Renders the CloudCC icon (packages/cloudcc/web/public/icon.svg) into the files the desktop app needs.
// Run on a Mac with Google Chrome installed: `pnpm --filter cloudcc-desktop icons`. The outputs are committed, so
// builds (and CI) never need this script.
//   build/icon.icns       macOS app icon (with the standard margin of macOS icons)
//   build/icon.ico        Windows app and installer icon
//   build/icons/*.png     Linux icons (16 to 1024)
//   assets/icon.png       window icon on Linux
//   assets/trayTemplate*.png  macOS menu bar icon (template image: black and transparent)
//   assets/tray*.png      Windows and Linux tray icon
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudcc-icons-'));

const GLYPH = '<g fill="none" stroke="#0C0D0F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 22 11 10-11 10"/><path d="M33 44h14"/></g>';
const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#F0883E"/>${GLYPH}</svg>`;
// macOS icons sit in an 824/1024 box with a margin around it.
const mac = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><svg x="100" y="100" width="824" height="824" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#F0883E"/>${GLYPH}</svg></svg>`;
// Menu bar: a black rounded square with the prompt cut out, so macOS can tint it for light and dark menu bars.
const template = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><mask id="m"><rect width="64" height="64" fill="#fff"/><g fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="m18 22 11 10-11 10"/><path d="M33 44h14"/></g></mask></defs><rect x="4" y="4" width="56" height="56" rx="13" fill="#000" mask="url(#m)"/></svg>`;

function render(svg, size, out) {
  const html = path.join(tmp, `r${size}.html`);
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--window-size=${size},${size}`, `--screenshot=${out}`, `file://${html}`], { stdio: 'ignore' });
}

// Linux and generic PNGs
for (const s of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) render(full, s, path.join(root, 'build', 'icons', `${s}x${s}.png`));
fs.copyFileSync(path.join(root, 'build', 'icons', '512x512.png'), path.join(root, 'assets', 'icon.png'));

// macOS .icns through iconutil
const iconset = path.join(tmp, 'icon.iconset');
fs.mkdirSync(iconset);
for (const s of [16, 32, 128, 256, 512]) {
  render(mac, s, path.join(iconset, `icon_${s}x${s}.png`));
  render(mac, s * 2, path.join(iconset, `icon_${s}x${s}@2x.png`));
}
execFileSync('iconutil', ['-c', 'icns', iconset, '-o', path.join(root, 'build', 'icon.icns')]);

// Windows .ico: PNG-compressed entries (supported since Windows Vista)
const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = icoSizes.map((s) => fs.readFileSync(path.join(root, 'build', 'icons', `${s}x${s}.png`)));
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const s = icoSizes[i];
  const e = 6 + i * 16;
  header.writeUInt8(s >= 256 ? 0 : s, e);
  header.writeUInt8(s >= 256 ? 0 : s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(png.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
fs.writeFileSync(path.join(root, 'build', 'icon.ico'), Buffer.concat([header, ...pngs]));

// Tray icons
render(template, 18, path.join(root, 'assets', 'trayTemplate.png'));
render(template, 36, path.join(root, 'assets', 'trayTemplate@2x.png'));
render(full, 16, path.join(root, 'assets', 'tray.png'));
render(full, 32, path.join(root, 'assets', 'tray@2x.png'));

fs.rmSync(tmp, { recursive: true, force: true });
console.log('icons written to build/ and assets/');
