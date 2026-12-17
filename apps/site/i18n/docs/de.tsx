import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Installation',
  desktop: 'Desktop-App',
  'first-run': 'Erster Start',
  onboarding: 'Einrichtung',
  using: 'CloudCC verwenden',
  remote: 'Fernzugriff',
  service: 'Hintergrunddienst',
  cli: 'CLI-Referenz',
  security: 'Sicherheitsmodell',
  troubleshooting: 'Fehlerbehebung',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Doku',
    description: 'CloudCC installieren, einrichten, von überall erreichen und als Hintergrunddienst unter macOS, Windows und Linux betreiben.',
  },
  eyebrow: 'Dokumentation',
  title: 'CloudCC-Doku',
  onThisPage: 'Auf dieser Seite',
  backHome: 'Zur Startseite',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC ist ein kleiner Server, der auf deinem Computer läuft und dir eine vollständige Weboberfläche für Claude Code gibt:
        Projekte, Chats, Live-Sessions, ein echtes Terminal, Dateien und Git. Du öffnest sie vom Handy, Laptop oder über deine eigene Domain.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Du brauchst <strong>Claude Code, installiert und angemeldet</strong>, auf demselben Computer (führe <code>claude</code> einmal
        in einem Terminal aus). Wähle eine dieser Varianten:
      </p>
      <h3>npx (empfohlen)</h3>
      <NpxBlock />
      <p>Braucht Node.js 22 oder neuer. Startet die neueste Version, ohne etwas global zu installieren.</p>
      <h3>Skript für macOS / Linux</h3>
      <CurlBlock />
      <p>Prüft auf Node.js 22+, installiert das Paket <code>cloudcc</code> global mit npm und startet es.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Installiert Node.js mit winget, falls es fehlt, und danach CloudCC. CloudCC selbst braucht keine Administratorrechte.</p>
      <h3>Globale Installation</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC gibt es auch als App für macOS, Windows und Linux: ein natives Fenster und ein Tray-Symbol über dem
        Hintergrunddienst. Du bekommst sie auf der <a href="/de/download/">Download-Seite</a>.
      </p>
      <ul>
        <li><strong>Noch kein CloudCC:</strong> Die App installiert den Hintergrunddienst mit ihrer eigenen Kopie von CloudCC und öffnet dann die Einrichtung in ihrem Fenster. Kein Node.js nötig.</li>
        <li><strong>CloudCC schon mit npm installiert:</strong> Die App findet den laufenden Dienst und verbindet sich damit.</li>
        <li><strong>Wenn du das Fenster schließt</strong>, bleibt CloudCC im Tray (in der Menüleiste unter macOS), dein Handy erreicht den Computer also weiterhin.</li>
      </ul>
      <h3>Erster Start</h3>
      <p>Die App ist noch nicht signiert, daher fragt dein System einmal, bevor es sie öffnet:</p>
      <ul>
        <li><strong>macOS:</strong> Rechtsklick auf CloudCC in Programme › Öffnen, dann noch einmal Öffnen. Oder öffne sie einmal und geh zu Systemeinstellungen › Datenschutz &amp; Sicherheit › Dennoch öffnen.</li>
        <li><strong>Windows:</strong> Wenn SmartScreen &quot;Der Computer wurde durch Windows geschützt&quot; meldet, klick auf Weitere Informationen › Trotzdem ausführen.</li>
        <li><strong>Linux:</strong> Mach die AppImage ausführbar (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) und starte sie, oder installiere das deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Sobald der Server bereit ist, <strong>öffnet CloudCC deinen Browser von selbst</strong> unter{' '}
        <code>http://localhost:4317/setup?token=…</code>. Das Token steht in deinem Terminal und gilt nur einmal: Niemand sonst in
        deinem Netzwerk kann die Einrichtung vor dir übernehmen.
      </p>
      <p>
        Auf einem Rechner ohne Bildschirm (zum Beispiel per SSH) kann sich kein Browser öffnen, daher wird der Einrichtungslink nur
        ausgegeben. Öffne ihn von einem anderen Gerät über einen SSH-Tunnel: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Konto</strong>: Benutzername und Passwort (mindestens 12 Zeichen, kein gängiges oder geleaktes Passwort, nicht gleich dem Benutzernamen). Gespeichert als Argon2-Hash.</li>
        <li><strong>Zwei-Faktor</strong> (optional): eine Authenticator-App mit 6-stelligen Codes. Du kannst den Schritt überspringen und ihn später in den Einstellungen aktivieren.</li>
        <li><strong>Claude-Profile</strong>: Jeder <code>~/.claude*</code>-Ordner mit Sessions ist ein Konto. Wähle aus, welche angezeigt werden, und gib ihnen Namen. Bei nur einem Profil bleibt der Profilwechsler ausgeblendet.</li>
        <li><strong>Git-Konto</strong>: CloudCC liest deine lokale Git-Identität und die Anmeldung der GitHub/GitLab-CLI (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Immer an</strong>: mit dem Computer starten, wach halten, solange Claude arbeitet, und Fernzugriff wählen. Das Betriebssystem wird auf dem Rechner erkannt, damit der passende Dienst installiert wird.</li>
        <li><strong>Fertig</strong>: Scanne den QR-Code, um CloudCC auf deinem Handy zu öffnen.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>Projekte</strong> sind Ordner, die nach Code aussehen (ein <code>.git</code>-Ordner, <code>package.json</code>, <code>CLAUDE.md</code>…). Sie bekommen Chats, Dateien und Versionskontrolle.</li>
        <li><strong>Chats</strong> sind Sessions, die anderswo gestartet wurden (Home-Ordner, Downloads, Scratch-Ordner).</li>
        <li><strong>Aktiv</strong> zeigt Sessions, die in CloudCC gestartet wurden, und solche, die in einem Terminal oder einer IDE auf demselben Computer laufen.</li>
        <li><strong>Archiv</strong> blendet Sessions aus den Hauptansichten aus. Die ursprünglichen <code>.jsonl</code>-Dateien werden nie verändert.</li>
        <li>In einer Session wechselst du zwischen <strong>Chat</strong> (Modell, Denkaufwand, Berechtigungsmodus, Anhänge, Slash-Befehle, Freigaben), <strong>Terminal</strong> (ein echtes Terminal), <strong>Dateien</strong> und <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Standardmäßig lauscht CloudCC auf <code>127.0.0.1:4317</code>. Wähle einen Weg, es von außen zu erreichen:</p>
      <table>
        <thead><tr><th>Option</th><th>Du brauchst</th><th>Gut für</th></tr></thead>
        <tbody>
          <tr><td>Lokales Netzwerk</td><td>Nichts</td><td>Ein Handy im selben WLAN</td></tr>
          <tr><td>Tailscale</td><td>Die Tailscale-App auf jedem Gerät</td><td>Privaten Zugriff ohne Domain</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Eine Domain mit DNS bei Cloudflare</td><td>Deine eigene Adresse aus jedem Browser</td></tr>
          <tr><td>Fortgeschritten</td><td>Deinen eigenen Reverse Proxy</td><td>Vorhandenen VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (geführt)</h3>
      <ol>
        <li>Installiere <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> oder den Paketmanager deiner Linux-Distribution).</li>
        <li>Wähle unter Einstellungen › Fernzugriff <strong>Eigene Domain</strong> und melde dich bei Cloudflare an. Wähle die Domain aus.</li>
        <li>Gib die gewünschte Adresse ein, zum Beispiel <code>claude.yourdomain.com</code>. CloudCC legt den Tunnel und den DNS-Eintrag an und startet ihn.</li>
      </ol>
      <p>
        <strong>Nameserver:</strong> Der kostenlose Cloudflare-Tarif setzt voraus, dass das DNS deiner Domain bei Cloudflare liegt.
        Deine Domain bleibt dort registriert, wo sie ist (Hostinger, GoDaddy…); du änderst nur ihre Nameserver. Cloudflare übernimmt
        deine bestehenden DNS-Einträge, prüfe aber, ob die Einträge für Website und E-Mail mitgekommen sind.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installiere Tailscale auf dem Computer und auf deinem Handy und melde dich mit demselben Konto an. Wähle unter Einstellungen ›
        Fernzugriff <strong>Tailscale</strong>: CloudCC führt <code>tailscale serve</code> aus und gibt dir eine HTTPS-Adresse wie{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Fortgeschritten: eigener Proxy</h3>
      <p>Richte einen beliebigen Reverse Proxy auf den lokalen Port und trage die öffentliche Adresse unter <strong>Öffentliche URL</strong> ein. Mit Caddy:</p>
      <CaddyBlock />
      <p>Achte darauf, dass der Proxy WebSockets weiterleitet (Caddy und aktuelle nginx-Versionen tun das).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC installiert sich nur für deinen Benutzer und fragt deshalb nie nach einem Administratorpasswort.</p>
      <table>
        <thead><tr><th>System</th><th>Wie es startet</th><th>Hält wach mit</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent unter <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Aufgabe <code>CloudCC</code> in der Aufgabenplanung bei der Anmeldung</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd-User-Unit <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Befehl</th><th>Was er macht</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Startet den Server (Standardbefehl).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Gibt einen neuen, einmal gültigen Einrichtungslink aus.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Verwaltet den Hintergrunddienst.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Setzt ein neues Passwort über das Terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Gibt die Version aus.</td></tr>
        </tbody>
      </table>
      <p>Die Daten liegen in <code>~/.cloudcc</code> (Konfiguration, Session-Index, Logs).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Wer angemeldet ist, kann Befehle auf deinem Computer ausführen. Behandle dein Passwort wie einen SSH-Schlüssel.</li>
        <li>Standardmäßig nur localhost. LAN und Tunnel werden ausdrücklich aktiviert.</li>
        <li>Passwörter werden mit Argon2 gehasht; nach 5 Fehlversuchen ist die Anmeldung 15 Minuten gesperrt.</li>
        <li>Optionale TOTP-Zwei-Faktor-Anmeldung und Sessions pro Gerät, die du aus der Ferne abmelden kannst.</li>
        <li>Der Dateimanager öffnet nur Ordner bekannter Projekte.</li>
        <li>Die Berechtigungsmodi von Claude Code und die Regeln in deiner <code>settings.json</code> gelten weiterhin; Freigaben erscheinen im Browser.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>„Claude Code ist nicht angemeldet“</h3>
      <p>Führe <code>claude</code> in einem Terminal auf demselben Computer aus, melde dich an und lade CloudCC neu.</p>
      <h3>Port 4317 ist belegt</h3>
      <p>Starte auf einem anderen Port: <code>cloudcc start --port 4400</code>.</p>
      <h3>Das Handy erreicht die LAN-Adresse nicht</h3>
      <p>Aktiviere Lokales Netzwerk in den Einstellungen, prüfe, ob beide Geräte im selben WLAN sind, und erlaube Node.js in deiner Firewall.</p>
      <h3>Das Terminal öffnet sich unter macOS nicht</h3>
      <p>Installiere neu mit <code>npm i -g cloudcc</code>; CloudCC repariert beim Start die Berechtigungen des Terminal-Helpers.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Ist das ein offizielles Produkt von Anthropic?</h3>
      <p>Nein. CloudCC ist ein Community-Projekt und nicht mit Anthropic verbunden.</p>
      <h3>Verlässt mein Code meinen Computer?</h3>
      <p>Nur das, was Claude Code ohnehin an Anthropic schickt. CloudCC läuft lokal; mit einem Tunnel läuft der Verkehr über dein eigenes Cloudflare- oder Tailscale-Konto.</p>
      <h3>Funktioniert es mit mehreren Claude-Konten?</h3>
      <p>Ja. Jeder <code>~/.claude*</code>-Ordner ist ein Profil, und neue Sessions laufen mit dem Profil, das du auswählst.</p>
      <h3>Wo melde ich Fehler?</h3>
      <p>
        Eröffne ein Issue auf <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
