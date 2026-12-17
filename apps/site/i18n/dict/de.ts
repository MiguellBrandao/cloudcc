import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · deine eigene Cloud für Claude Code',
    description:
      'Open-Source-Weboberfläche für Claude Code, die auf deinem Computer läuft. Öffne deine Projekte, Chats, Live-Sessions, Terminal, Dateien und Git vom Handy, Laptop oder über deine eigene Domain. Ein Befehl: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code Web-UI', 'Claude Code auf dem Handy', 'Claude Code remote', 'selbst gehostet', 'KI-Coding-Agent', 'Terminal', 'cloudcc'],
  },
  nav: {
    features: 'Funktionen',
    how: 'So funktioniert’s',
    remote: 'Fernzugriff',
    docs: 'Doku',
    star: 'Stern auf GitHub',
    openMenu: 'Menü öffnen',
    closeMenu: 'Menü schließen',
    main: 'Hauptmenü',
    mobile: 'Mobil',
    language: 'Sprache',
  },
  install: {
    label: 'Installationsart',
    npxHint: 'Braucht Node.js 22 oder neuer. Öffnet deinen Browser, sobald es bereit ist.',
    curlHint: 'Prüft, ob Node.js da ist, und installiert und startet dann CloudCC.',
    psHint: 'PowerShell. Keine Administratorrechte nötig.',
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyCommand: 'Befehl kopieren',
  },
  hero: {
    badge: 'Open Source · für Claude Code · macOS, Windows & Linux',
    title1: 'Deine eigene Cloud',
    title2: 'für Claude Code.',
    lead: 'Läuft auf deinem Computer. Öffne deine Projekte, Chats und Live-Sessions vom Handy, Laptop oder über deine eigene Domain.',
    docs: 'Zur Doku',
  },
  mock: {
    projects: 'Projekte',
    running: 'Aktiv',
    task: 'Gutscheincodes im Checkout',
    user: 'Füge Gutscheincodes zum Checkout hinzu. Vorerst nur prozentuale Rabatte.',
    claude: 'Ich wende den Rabatt auf jede Position an und lasse die Tests laufen.',
    passed: '8 bestanden',
    composer: 'Frag Claude… / für Befehle, @ für Dateien',
  },
  features: {
    eyebrow: 'Funktionen',
    title: 'Alles, was Claude Code kann. Jetzt im Browser.',
    chat: ['Vollwertiger Chat', 'Modelle, Denkaufwand, die Modi Auto, Plan, Accept edits und Manual. Anhänge, Slash-Befehle, Token-Verbrauch.'],
    shell: ['Echtes Terminal', 'Die Claude-CLI in einem echten Terminal, mit Tabs und einer Tastenleiste für die Handytastatur.'],
    projects: ['Projekte und Chats', 'Liest jeden .claude-Ordner, den du hast, und trennt Projekte automatisch von losen Chats.'],
    files: ['Dateimanager', 'Dateien in jedem Projekt durchsuchen, bearbeiten, hochladen und herunterladen.'],
    git: ['Versionskontrolle', 'Diffs, Commits, Branches, Push und Pull mit deinem GitHub- oder GitLab-Konto.'],
    phone: ['Fürs Handy gemacht', 'Als App installierbar, also ist ein Befehl vom Sofa aus mit einem Tipp freigegeben.'],
  },
  how: {
    eyebrow: 'So funktioniert’s',
    title: 'Ein Befehl. Danach vergisst du, dass es läuft.',
    run: {
      title: '1. Starten',
      body: 'Findet deine Claude-Ordner und öffnet die Einrichtungsseite von selbst im Browser.',
      found: '2 Profile · 34 Projekte',
      listening: 'Läuft auf localhost:4317',
      opening: 'Browser wird geöffnet…',
    },
    setup: {
      title: '2. Im Browser einrichten',
      body: 'Ein kurzer Assistent: Konto, Claude-Profile, Git und Fernzugriff.',
      account: 'Konto und Passwort',
      github: 'GitHub verbunden',
      twoFactor: 'Zwei-Faktor (optional)',
    },
    always: {
      title: '3. Immer an',
      body: 'Registriert sich als nativer Hintergrunddienst unter macOS, Windows oder Linux.',
      login: 'Startet bei der Anmeldung',
    },
  },
  remote: {
    eyebrow: 'Fernzugriff',
    title: 'Keine offenen Ports. Deine eigene Domain.',
    lead: 'Wähle, wie du deinen Computer erreichst. CloudCC kümmert sich um Tunnel, Zertifikat und Anmeldung.',
    lan: ['Lokales Netzwerk', 'Gleiches WLAN, QR-Code scannen'],
    tailscale: ['Tailscale', 'Privates Netz für deine Geräte, keine Domain nötig'],
    domain: ['Eigene Domain', 'Cloudflare Tunnel mit deiner Domain, automatisches HTTPS'],
    proxy: ['Fortgeschritten: eigener Proxy', 'Caddy, nginx, ein VPS… auf den lokalen Port zeigen lassen'],
    free: 'kostenlos',
    recommended: 'empfohlen',
    manual: 'manuell',
  },
  cta: {
    title: 'In 30 Sekunden startklar.',
    docs: 'Zur Doku',
  },
  footer: {
    legal: '© 2026 CloudCC · MIT-Lizenz · Community-Projekt, nicht mit Anthropic verbunden.',
    docs: 'Doku',
    changelog: 'Changelog',
  },
};

export default dict;
