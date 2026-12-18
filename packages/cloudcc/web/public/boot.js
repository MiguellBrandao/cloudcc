// The boot screen in the theme picked in Settings > Appearance (lib/prefs.ts saves these colours). A file, not an
// inline <script>, so the page's Content-Security-Policy can refuse every inline script.
try {
  var b = JSON.parse(localStorage.getItem('cloudcc.boot') || 'null');
  if (b) {
    var r = document.documentElement.style;
    r.setProperty('--boot-bg', b.bg); r.setProperty('--boot-line', b.line); r.setProperty('--boot-muted', b.muted); r.setProperty('--boot-accent', b.accent);
    r.background = b.bg; r.colorScheme = b.dark ? 'dark' : 'light';
  }
} catch (e) {}
