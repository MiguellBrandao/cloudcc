import { GITHUB } from '../config';
import {
  CaddyBlock,
  CLAUDE_CODE_DOCS,
  CLOUDFLARED_LINUX,
  CloudflaredBlock,
  CurlBlock,
  FirstRunBlock,
  GlobalInstallBlock,
  LINUX_UNIT,
  LinuxRunBlock,
  MAC_AGENT,
  MacQuarantineBlock,
  NpxBlock,
  PsBlock,
  SecondProfileBlock,
  ServiceBlock,
  SshTunnelBlock,
  TAILSCALE_DOWNLOAD,
} from './shared';
import type { DocsContent } from './types';

const groups: DocsContent['groups'] = {
  start: 'Erste Schritte',
  use: 'CloudCC verwenden',
  anywhere: 'Apps und Zugriff',
  reference: 'Referenz',
};

const toc: DocsContent['toc'] = {
  install: 'Installation',
  'first-run': 'Erster Start',
  'sign-in': 'Anmelden',
  home: 'Projekte und Chats',
  chat: 'Der Chat',
  terminal: 'Terminals',
  files: 'Dateien',
  git: 'Git',
  plugins: 'Plugins, Skills und Connectors',
  'chrome-artifacts': 'Claude in Chrome und Artifacts',
  accounts: 'Konten und Nutzung',
  notifications: 'Benachrichtigungen',
  settings: 'Einstellungen und Sprachen',
  desktop: 'Desktop-App',
  phone: 'Auf dem Handy',
  remote: 'Fernzugriff',
  service: 'Hintergrunddienst',
  cli: 'CLI-Referenz',
  config: 'Konfiguration und Daten',
  security: 'Sicherheit',
  troubleshooting: 'Fehlerbehebung',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Doku',
    description:
      'CloudCC installieren und einrichten, Chat, Terminals, Dateien und Git nutzen, vom Handy oder über deine eigene Domain darauf zugreifen und es als Hintergrunddienst unter macOS, Windows und Linux betreiben.',
  },
  eyebrow: 'Dokumentation',
  title: 'CloudCC-Doku',
  onThisPage: 'Auf dieser Seite',
  backHome: 'Zur Startseite',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC ist ein kleiner Server, der auf deinem eigenen Computer läuft, direkt neben Claude Code. Er liest alle deine
        Claude-Code-Ordner (<code>~/.claude</code>, <code>~/.claude-work</code>…), sortiert die Sessions in Projekte und
        Chats und gibt dir eine vollständige Web-App: Chat, Terminals, Dateien und Git. Öffne sie im Browser, in der
        Desktop-App oder auf dem Handy. Dein Code und deine Unterhaltungen bleiben auf deinem Computer: Es gibt kein
        CloudCC-Konto und keinen CloudCC-Server dazwischen.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        Auf dem Computer, auf dem CloudCC läuft, brauchst du{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a>, <strong>installiert und angemeldet</strong> (führe <code>claude</code>{' '}
        einmal in einem Terminal aus). Wähle dann einen Weg, CloudCC zu installieren.
      </p>
      <h3>Desktop-App (empfohlen)</h3>
      <p>
        Lade die App für macOS, Windows oder Linux von der <a href="/de/download/">Download-Seite</a> herunter. Sie
        installiert alles, was sie braucht, einschließlich CloudCC selbst, du brauchst also kein Node.js. Siehe{' '}
        <a href="#desktop">Desktop-App</a>.
      </p>
      <h3>Im Terminal mit npx</h3>
      <NpxBlock />
      <p>
        Erfordert Node.js 22 oder neuer. CloudCC startet, findet deine Claude-Ordner und öffnet die Einrichtung in deinem
        Browser. So installierst du es stattdessen global:
      </p>
      <GlobalInstallBlock />
      <h3>Installationsskripte</h3>
      <p>macOS und Linux: prüft auf Node.js 22+, installiert CloudCC mit npm und startet es dann.</p>
      <CurlBlock />
      <p>Windows (PowerShell): installiert Node.js mit winget, falls es fehlt, und dann CloudCC. CloudCC selbst braucht keine Administratorrechte.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>Beim ersten Start gibt CloudCC einen <strong>einmaligen Einrichtungslink</strong> aus und öffnet ihn im Browser:</p>
      <FirstRunBlock />
      <p>
        Dank des Tokens im Link kann niemand sonst in deinem Netzwerk CloudCC vor dir übernehmen. Link verloren? Führe{' '}
        <code>cloudcc setup</code> aus. Auf einem Computer ohne Bildschirm (zum Beispiel über SSH) öffnest du den Link von
        einem anderen Gerät über einen SSH-Tunnel:
      </p>
      <SshTunnelBlock />
      <p>Die Einrichtung dauert etwa zwei Minuten:</p>
      <ol>
        <li>
          <strong>Konto.</strong> Ein Benutzername und ein Passwort mit mindestens 6 Zeichen, darunter ein Buchstabe, eine
          Ziffer und ein Symbol. Es darf kein gängiges Passwort und nicht dein Benutzername sein. Es wird als Argon2id-Hash
          gespeichert.
        </li>
        <li>
          <strong>Sicherheit</strong> (optional). Füge einen Passkey hinzu (Face ID, Touch ID, Windows Hello oder einen
          Sicherheitsschlüssel) und/oder Zwei-Faktor-Codes aus einer Authenticator-App wie 1Password, Google Authenticator
          oder Authy. Mit Zwei-Faktor bekommst du einmalig nutzbare Wiederherstellungscodes: Bewahre sie sicher auf. Du
          kannst das auch später in den Einstellungen erledigen.
        </li>
        <li>
          <strong>Claude-Profile.</strong> Jeder <code>.claude*</code>-Ordner mit Sessions ist ein Claude-Konto. Wähle aus,
          welche angezeigt werden, gib ihnen Namen und lege das Standardprofil fest. Bei nur einem Profil bleibt die
          Profilauswahl ausgeblendet.
        </li>
        <li>
          <strong>Git-Konto.</strong> CloudCC zeigt die lokale Git-Identität und die gefundene Anmeldung der GitHub- oder
          GitLab-CLI (<code>gh</code>, <code>glab</code>), damit du von überall pushen, pullen und Pull Requests öffnen
          kannst.
        </li>
        <li>
          <strong>Immer an.</strong> CloudCC bei der Anmeldung starten (der passende Dienst für dein System wird
          installiert, ohne Administratorpasswort), den Computer wach halten, während Claude arbeitet, und den Zugriff im
          lokalen Netzwerk öffnen.
        </li>
        <li>
          <strong>Desktop-App</strong> (optional, in Desktop-Browsern angezeigt). Ein Link zum Download der App, die sich
          mit genau diesem CloudCC verbindet.
        </li>
        <li>
          <strong>Fertig.</strong> Scanne den QR-Code mit deinem Handy, um CloudCC dort zu öffnen.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Passwort:</strong> Melde dich mit Benutzername und Passwort an.</li>
        <li>
          <strong>Zwei-Faktor:</strong> Ist es eingeschaltet, fragt CloudCC danach den 6-stelligen Code aus deiner
          Authenticator-App ab. Stattdessen funktioniert auch ein Wiederherstellungscode, jeder genau einmal.
        </li>
        <li>
          <strong>Passkeys:</strong> Wähle <strong>Mit Passkey anmelden</strong>. Browser erlauben Passkeys nur unter{' '}
          <code>https://</code>-Adressen und auf <code>localhost</code>, und ein Passkey gehört zu der Adresse, auf der er
          erstellt wurde. Füge also für jede Adresse, die du nutzt, einen hinzu (zum Beispiel deine Tailscale-Adresse und
          deine eigene Domain). Unter einer einfachen <code>http://</code>-LAN-Adresse nutzt du dein Passwort.
        </li>
        <li>
          <strong>In der Desktop-App:</strong> Das App-Fenster kann die Passkeys des Systems nicht nutzen. Deshalb öffnet{' '}
          <strong>Mit Passkey anmelden</strong> deinen Standardbrowser, du bestätigst dort, und der Browser gibt einen
          einmaligen Code an die App zurück (2 Minuten gültig). Der Browser selbst bleibt abgemeldet. Neue Passkeys fügst du
          in einem Browser hinzu.
        </li>
      </ul>
      <p>
        Jedes Gerät bekommt eine eigene Session für 30 Tage. Unter <strong>Einstellungen › Sicherheit</strong> siehst du
        die Geräte und kannst sie abmelden. Passwort vergessen? Führe <code>cloudcc reset-password</code> auf dem Computer
        aus.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Start</strong> zeigt, was gerade läuft (eine Session, die auf dich wartet, wird hervorgehoben), sowie
        aktuelle Projekte und Chats. <strong>Projekte</strong>, <strong>Chats</strong> und <strong>Aktiv</strong> haben
        eigene Seiten, und <strong>Cmd/Ctrl+K</strong> durchsucht alles.
      </p>
      <ul>
        <li>
          Ein <strong>Projekt</strong> ist ein Ordner, der nach Code aussieht: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> und Ähnliches.
          Sessions in Claude-Code-Worktrees werden unter ihrem Hauptprojekt gruppiert. Du kannst jedes davon anheften,
          umbenennen oder neu einordnen.
        </li>
        <li>Ein <strong>Chat</strong> ist eine Session, die anderswo gestartet wurde (dein Home-Ordner, Downloads, Scratch-Ordner).</li>
        <li>
          <strong>Aktiv</strong> listet Sessions, die in CloudCC gestartet wurden, Sessions, die in einem Terminal oder einer
          IDE auf demselben Computer laufen, und Terminals, die einen Befehl ausführen.
        </li>
      </ul>
      <h3>Ein Projekt hinzufügen</h3>
      <ul>
        <li><strong>Ordner öffnen</strong> auf dem Computer: Navigiere dorthin oder füge einen Pfad wie <code>~/code/app</code> ein.</li>
        <li>
          <strong>Repository klonen:</strong> Wähle eines deiner GitHub-Repositorys (über die GitHub-CLI, nach{' '}
          <code>gh auth login</code>) oder füge eine beliebige Git-URL ein, https oder ssh.
        </li>
        <li><strong>Neues Projekt:</strong> ein leerer Ordner, auf Wunsch mit <code>git init</code> und einer README.</li>
      </ul>
      <p>
        Neue Projekte und Klone landen im <strong>Projektordner</strong>, den du in den Einstellungen ändern kannst. In
        einer Session wechselst du über die Leiste oben zwischen <strong>Chat</strong>, <strong>Terminal</strong>,{' '}
        <strong>Dateien</strong> und <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        Der Chat ist der Claude-Code-Erweiterung für VS Code nachempfunden. Jeder Zug von Claude liest sich als Zeitleiste
        aus unaufdringlichen Tool-Zeilen mit Diffs, die du aufklappen kannst. Sessions, die du hier startest, sind normale
        Claude-Code-Sessions und erscheinen deshalb auch in der CLI und in deiner IDE.
      </p>
      <h3>Das Eingabefeld</h3>
      <ul>
        <li>
          <strong>Modell:</strong> Mit <strong>Standard</strong> wählt Claude Code das Modell, oder du wählst Opus, Fable,
          Sonnet, Haiku und weitere Modelle. Im selben Menü findest du den Regler für den <strong>Aufwand</strong> (Low bis
          Max) und <strong>Ultracode</strong>, bei dem Claude die Arbeit plant und dafür Sub-Agents startet (bei Modellen,
          die das unterstützen).
        </li>
        <li>
          <strong>Modus:</strong> <strong>Manuell</strong> fragt vor Änderungen und Befehlen, <strong>Edits annehmen</strong>{' '}
          ändert Projektdateien ohne Rückfrage, <strong>Planen</strong> erkundet und legt einen Plan vor, bevor etwas
          geändert wird, und <strong>Auto</strong> führt aus, was es als wenig riskant einschätzt, und blockiert den Rest.
          Klicke auf den Modus oder drücke <strong>Shift+Tab</strong>, um ihn zu wechseln.
        </li>
        <li>
          <strong><code>/</code>-Menü:</strong> Befehle und Skills, die eigenen Skills des Projekts zuerst, dazu Anhängen,
          Unterhaltung komprimieren, Export als Markdown, Nutzung und mehr.
        </li>
        <li><strong><code>@</code>-Erwähnungen:</strong> Tippe <code>@</code>, um eine Datei des Projekts zu erwähnen.</li>
        <li><strong>Anhänge:</strong> Hänge Dateien an oder füge Bilder ein und ziehe sie hinein.</li>
        <li>
          <strong>Sprachdiktat:</strong> Tippe auf das Mikrofon, um zu diktieren. In den Einstellungen wählst du das Diktat
          von Claude Code oder das deines Browsers. Browser erlauben das Mikrofon nur unter <code>https://</code> oder auf
          dem Computer, auf dem CloudCC läuft.
        </li>
        <li>Während Claude arbeitet, kannst du weiterschreiben: Die Nachricht wird in die Warteschlange gestellt. Die Kontextnutzung der Session wird neben dem Eingabefeld angezeigt.</li>
      </ul>
      <h3>Fragen und Freigaben</h3>
      <p>
        Stellt Claude eine Frage, erscheint sie direkt über dem Eingabefeld: Wähle eine oder mehrere Antworten, schreibe
        deine eigene oder füge eine Notiz hinzu. Tool-Freigaben bieten <strong>Erlauben</strong>,{' '}
        <strong>Immer erlauben</strong> oder <strong>Ablehnen</strong>. Die Berechtigungsregeln in der{' '}
        <code>settings.json</code> von Claude Code gelten weiterhin.
      </p>
      <h3>Agent-Übersicht und Panels</h3>
      <p>
        Die <strong>Agent-Übersicht</strong> zeigt jeden Sub-Agent live: was er gerade tut, wie lange er gebraucht hat und
        wie viele Tokens er verbraucht hat, dazu die Aufgabenliste von Claude. Weitere Panels zeigen die Plan-Nutzung, den
        Session-Status und die <code>CLAUDE.md</code> des Projekts.
      </p>
      <h3>Hinweise</h3>
      <p>
        Hinweise im Chat erklären Limits (ein 5-Stunden- oder Wochenlimit, das bald erreicht oder erreicht ist, und wann es
        zurückgesetzt wird), Fehler (Claude Code nicht angemeldet, überlastet, Abrechnung) und warum ein Zug gestoppt hat.
        Ist eine Session in einer anderen App auf dem Computer offen, kannst du sie hier mitverfolgen; eine gesendete
        Nachricht setzt sie in CloudCC fort.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Jedes Projekt hat eigene Terminals: echte Shells (PTY), die auf dem Server leben. Du siehst auf jedem Gerät dieselben
        Tabs, und sie laufen weiter, wenn du die Seite schließt. Öffne ein neues Terminal, ein Terminal in einem Ordner oder
        die Claude-Code-CLI.
      </p>
      <p>
        <strong>Diesen Chat in der CLI öffnen</strong> setzt den aktuellen Chat in einem Terminal-Tab fort. Solange Claude
        dort läuft, ist der Web-Chat schreibgeschützt und zeigt eine Leiste <strong>Zum Terminal</strong>; er wird wieder
        bearbeitbar, sobald du Claude im Terminal beendest.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Durchsuche die Dateien des Projekts und bearbeite sie mit Syntaxhervorhebung (<strong>Cmd/Ctrl+S</strong>{' '}
        speichert). Hochladen, herunterladen, umbenennen und löschen. Der Dateimanager öffnet nur Pfade innerhalb des
        Projekts, symbolische Links eingeschlossen.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Sieh dir Änderungen und Diffs an, stage Dateien und committe mit einer Nachricht, die du schreibst oder Claude für
        dich schreibt. Wechsle und erstelle Branches, pulle, pushe, lies den Verlauf und öffne einen Pull Request. CloudCC
        nutzt die Git-Identität und die <code>gh</code>- oder <code>glab</code>-Anmeldung, die bereits auf dem Computer
        vorhanden sind.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        Die Seite <strong>Plugins</strong> verwaltet, was jedes Claude-Profil nutzen kann: installierte Plugins,
        Marketplaces und ihren Katalog, Skills und MCP-Connectors mit ihrem Status. Schalte etwas überall oder nur für ein
        Projekt ein. Füge eigene Connectors hinzu, bearbeite Skills oder lade einen Skill als Zip hoch. Bevor ein Plugin
        installiert oder ein Connector hinzugefügt wird, der Code auf deinem Computer ausführt, fragt CloudCC immer nach.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Chats können <strong>Claude in Chrome</strong> nutzen, um in deinem Browser zu arbeiten, und{' '}
        <strong>Claude-Artifacts</strong> veröffentlichen (Seiten, Folien und Whiteboards in deinem claude.ai-Konto), wie in
        der CLI und der VS-Code-Erweiterung. Beides schaltest du pro Profil unter{' '}
        <strong>Einstellungen › Claude-Profile</strong> ein oder aus. Claude in Chrome folgt der Einstellung von Claude
        Code, solange du es hier nicht festlegst.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Jeder <code>~/.claude*</code>-Ordner ist ein Profil, und jede neue Session läuft mit dem Profil, das du wählst.{' '}
        <strong>Konto und Nutzung</strong> zeigt die Limits jedes Plans (5 Stunden und wöchentlich), dieselben Zahlen wie{' '}
        <code>/usage</code> in Claude Code. Um ein zweites Konto hinzuzufügen, melde dich einmal mit einem anderen
        Konfigurationsordner bei Claude Code an:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC benachrichtigt dich, wenn Claude eine Freigabe braucht, eine Frage stellt, fertig ist oder mit einem Fehler
        stoppt, und auf Wunsch auch, wenn ein Sub-Agent fertig ist, ein langer Terminalbefehl endet oder die Nutzung sich
        einem Limit nähert. Die Ereignisse wählst du unter <strong>Einstellungen › Benachrichtigungen</strong>, und dort
        kannst du auch eine Testbenachrichtigung senden.
      </p>
      <ul>
        <li><strong>In der App:</strong> Toasts, ein Ungelesen-Zähler im Tab-Titel und ein Punkt auf dem Favicon.</li>
        <li><strong>Im Browser:</strong> Systembenachrichtigungen, solange die Seite verborgen ist.</li>
        <li>
          <strong>Web Push:</strong> wird von deinem Computer an dein Handy gesendet, auch wenn CloudCC dort geschlossen ist.
          Erfordert HTTPS, und auf iPhone und iPad funktioniert es in der App, die zum Home-Bildschirm hinzugefügt wurde.
        </li>
        <li><strong>Desktop-App:</strong> native Benachrichtigungen, auch wenn das Fenster verborgen ist.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Fernzugriff:</strong> lokales Netzwerk, Tailscale, eigene Domain oder dein eigener Proxy.</li>
        <li><strong>Sicherheit:</strong> Passwort, Passkeys, Zwei-Faktor und angemeldete Geräte.</li>
        <li><strong>Benachrichtigungen:</strong> Ereignisse und Geräte.</li>
        <li><strong>Claude-Profile:</strong> Namen, Standardprofil, Claude in Chrome und Artifacts.</li>
        <li><strong>Git-Konten</strong> und der <strong>Projektordner</strong>.</li>
        <li><strong>Immer an:</strong> bei der Anmeldung starten und den Computer wach halten.</li>
        <li><strong>Darstellung:</strong> Theme Graphit, Schiefer, Zink oder Hell, Akzentfarbe, Größe der Oberfläche und Chat-Breite.</li>
        <li><strong>Sprache</strong> und <strong>Diktat</strong>.</li>
      </ul>
      <p>
        CloudCC spricht 11 Sprachen in der App, auf dieser Website und in der CLI: Englisch, Portugiesisch (Portugal und
        Brasilien), Spanisch, Französisch, Deutsch, Italienisch, Japanisch, Koreanisch, traditionelles Chinesisch und
        Indonesisch.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        Die Desktop-App für macOS, Windows und Linux ist ein natives Fenster und ein Symbol in der Menüleiste bzw. im
        Infobereich über dem Hintergrunddienst. Sie startet nie einen zweiten Server. Du bekommst sie auf der{' '}
        <a href="/de/download/">Download-Seite</a>.
      </p>
      <h3>Dieser Computer oder ein anderer</h3>
      <p>
        Beim ersten Start fragt die App, wo CloudCC läuft, und merkt sich das. Später änderst du es mit{' '}
        <strong>Verbindung wechseln…</strong> im App-Menü oder im Symbol in der Menüleiste.
      </p>
      <ul>
        <li>
          <strong>Diesen Computer verwenden.</strong> Gibt es noch kein CloudCC, installiert die App den Hintergrunddienst
          mit der in der App enthaltenen Kopie von CloudCC und öffnet die Einrichtung in ihrem Fenster. Ist CloudCC schon mit
          npm installiert, findet die App den laufenden Dienst, verbindet sich damit und fragt, bevor sie ihn auf eine
          neuere Kopie aus der App umstellt.
        </li>
        <li>
          <strong>Mit einem anderen Computer verbinden.</strong> Gib die Adresse eines CloudCC ein, das woanders läuft (eine
          Tailscale-Adresse, deine eigene Domain oder eine LAN-Adresse wie <code>http://192.168.1.64:4317</code>). Die App
          prüft, ob CloudCC dort antwortet, warnt vor einfachem <code>http://</code> über das Internet, und du meldest dich
          wie im Browser an. Auf diesem Computer wird nichts installiert. Zuletzt genutzte Adressen bleiben gespeichert und
          lassen sich mit einem Klick wiederverwenden.
        </li>
      </ul>
      <h3>Menüleiste und Fenster</h3>
      <p>
        <strong>Schließt du das Fenster</strong>, bleibt die App in der Menüleiste und der Dienst läuft weiter, damit dein
        Handy den Computer weiterhin erreicht. Das Symbol zeigt laufende Chats und wartende Freigaben. Darüber kannst du den
        Dienst pausieren oder fortsetzen, die App bei der Anmeldung öffnen, nach Updates suchen, die App beenden oder den
        Dienst stoppen und beenden. Benachrichtigungen sind nativ, und ein Klick darauf holt das Fenster zurück.
      </p>
      <h3>Updates</h3>
      <p>
        Die App prüft GitHub Releases. Unter Windows und als Linux-AppImage aktualisiert sie sich direkt. Unter macOS
        meldet die App, wenn eine neue Version da ist, und öffnet die Download-Seite. Der Dienst läuft nach einem Update
        weiter.
      </p>
      <h3>Erster Start</h3>
      <p>Die Builds sind noch nicht signiert, daher fragt dein System einmal nach, bevor es die App öffnet:</p>
      <ul>
        <li>
          <strong>macOS:</strong> Rechtsklick auf CloudCC unter Programme › Öffnen, dann erneut Öffnen. Oder versuche, sie zu
          öffnen, und gehe dann zu Systemeinstellungen › Datenschutz &amp; Sicherheit › Trotzdem öffnen. Oder führe aus:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> Meldet SmartScreen „Der Computer wurde durch Windows geschützt“, klicke auf Weitere Informationen › Trotzdem ausführen.</li>
        <li><strong>Linux:</strong> Mache das AppImage ausführbar und starte es, oder installiere das deb-Paket:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Es gibt keine App im App Store: CloudCC ist eine Progressive Web App. Öffne deine CloudCC-Adresse auf dem Handy und
        füge sie zum Home-Bildschirm hinzu, dann bekommst du ein Symbol und eine Vollbild-App.
      </p>
      <ul>
        <li><strong>iPhone und iPad:</strong> Tippe in Safari auf Teilen und dann auf Zum Home-Bildschirm.</li>
        <li><strong>Android:</strong> Öffne in Chrome das Menü und tippe auf App installieren.</li>
      </ul>
      <p>
        Über einfaches <code>http://</code> (zum Beispiel eine LAN-Adresse) installieren iPhone und iPad die App trotzdem,
        aber Benachrichtigungen, Passkeys und das Mikrofon brauchen HTTPS, und Chrome unter Android legt nur eine
        Browser-Verknüpfung an. Nutze <a href="#remote">Tailscale oder eine eigene Domain</a> für HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC lauscht immer auf <code>127.0.0.1</code>. Wie du es sonst noch erreichst, wählst du unter{' '}
        <strong>Einstellungen › Fernzugriff</strong>:
      </p>
      <table>
        <thead><tr><th>Option</th><th>Du brauchst</th><th>Gut für</th></tr></thead>
        <tbody>
          <tr><td>Lokales Netzwerk</td><td>Nichts</td><td>Ein Handy im selben WLAN (QR-Code)</td></tr>
          <tr><td>Tailscale</td><td>Die Tailscale-App auf jedem Gerät</td><td>Privater HTTPS-Zugriff, ohne Domain</td></tr>
          <tr><td>Eigene Domain (Cloudflare Tunnel)</td><td>Eine Domain mit Cloudflare-DNS</td><td>Deine eigene Adresse in jedem Browser, ohne offene Ports</td></tr>
          <tr><td>Fortgeschritten</td><td>Dein eigener Reverse Proxy</td><td>Ein vorhandener VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Lokales Netzwerk</h3>
      <p>
        Schalte <strong>Lokales Netzwerk</strong> ein, dann lauscht CloudCC auch auf deiner LAN-Adresse (zum Beispiel{' '}
        <code>http://192.168.1.42:4317</code>). Scanne den QR-Code mit deinem Handy. Localhost funktioniert weiter, während
        du es ein- oder ausschaltest.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installiere <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> auf dem Computer und auf deinem Handy, melde dich auf beiden
        mit demselben Konto an und wähle <strong>Tailscale</strong>. CloudCC führt <code>tailscale serve</code> aus und gibt
        dir eine HTTPS-Adresse wie <code>https://my-pc.tail1234.ts.net</code>, die nur deine Geräte erreichen.
      </p>
      <h3>Eigene Domain mit Cloudflare Tunnel (geführt)</h3>
      <ol>
        <li>
          Installiere <code>cloudflared</code> (unter Linux nutzt du die <a href={CLOUDFLARED_LINUX}>Linux-Pakete</a>):
          <CloudflaredBlock />
        </li>
        <li>
          Das DNS deiner Domain muss bei Cloudflare liegen (der kostenlose Plan reicht). Die Domain bleibt registriert, wo
          sie ist; du änderst nur ihre Nameserver. Prüfe, ob die Einträge für deine Website und deine E-Mail übernommen
          wurden.
        </li>
        <li>
          Wähle in CloudCC <strong>Cloudflare Tunnel</strong>, melde dich bei Cloudflare an, wähle die Domain und gib einen
          Hostnamen wie <code>claude.example.com</code> ein.
        </li>
      </ol>
      <p>CloudCC legt den Tunnel und den DNS-Eintrag an und hält den Tunnel am Laufen, auch nach einem Neustart. An deinem Router werden keine Ports geöffnet.</p>
      <h3>Fortgeschritten: eigener Proxy</h3>
      <p>Richte einen beliebigen Reverse Proxy auf den lokalen Port und trage seine Adresse als <strong>Öffentliche URL</strong> ein. Mit Caddy:</p>
      <CaddyBlock />
      <p>Achte darauf, dass der Proxy WebSockets weiterleitet: Chats und Terminals brauchen sie (Caddy und aktuelle nginx-Versionen tun das).</p>
      <p>
        <strong>Hinweis:</strong> Wenn du CloudCC im Internet erreichbar machst, wird seine Anmeldeseite öffentlich. Nutze ein
        starkes Passwort und füge einen Passkey oder Zwei-Faktor hinzu.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC kann bei deiner Anmeldung starten und neu starten, wenn es stoppt. Die Einrichtung bietet das an, oder du
        führst <code>cloudcc service install</code> aus. Es wird <strong>nur für deinen Benutzer</strong> installiert und
        fragt daher nie nach einem Administratorpasswort.
      </p>
      <table>
        <thead><tr><th>System</th><th>Wie es startet</th><th>Hält wach mit</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Aufgabenplanung-Aufgabe <code>CloudCC</code> bei der Anmeldung (verborgenes Fenster)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd-Benutzer-Unit <code>{LINUX_UNIT}</code> + Lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Hast du CloudCC mit <code>npx</code> gestartet, installiert die Dienstinstallation CloudCC zuerst global, damit der
        Dienst nicht vom temporären Cache von npm abhängt. Das Wachhalten des Computers kannst du in den Einstellungen
        ausschalten.
      </p>
      <h3>Nach einem Neustart</h3>
      <p>
        Ein Neustart von CloudCC (oder des Computers) schließt die Chats und Terminals, die darin laufen. Chats, die mitten
        in einem Zug waren, zeigen, warum Claude gestoppt hat, und einen Button <strong>Weiter</strong>, und eine Nachricht
        an einen Chat, den der Neustart geschlossen hat, setzt die Session fort, statt fehlzuschlagen.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Befehl</th><th>Was er tut</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Startet CloudCC (wie <code>cloudcc start</code>). Läuft es auf dem Port bereits, wird es nur geöffnet.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Startet auf einem Port (Standard 4317) und einer Adresse (Standard <code>127.0.0.1</code>, oder <code>0.0.0.0</code> bei eingeschaltetem Zugriff im lokalen Netzwerk), auf Wunsch ohne den Browser zu öffnen.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Gibt den einmaligen Einrichtungslink aus (und öffnet ihn).</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Zeigt, ob CloudCC läuft.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Installiert den Hintergrunddienst und startet ihn.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Entfernt den Hintergrunddienst.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Zeigt den Zustand des Dienstes.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Startet den Hintergrunddienst.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Stoppt ihn (bei deiner nächsten Anmeldung startet er wieder).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Legt ein neues Passwort fest. Schaltet außerdem Zwei-Faktor aus und meldet alle Geräte ab.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Hilfe zu einem Befehl.</td></tr>
        </tbody>
      </table>
      <h3>Globale Optionen</h3>
      <table>
        <thead><tr><th>Option</th><th>Was sie tut</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Sprache der Meldungen: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Gibt die Version aus.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Zeigt die Hilfe.</td></tr>
        </tbody>
      </table>
      <p>
        Ohne <code>--lang</code> nutzt die CLI <code>CLOUDCC_LANG</code>, dann <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> und die Systemsprache.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC speichert seine eigenen Daten in <code>~/.cloudcc</code> (oder <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Pfad</th><th>Inhalt</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Konto (Argon2-Hash), Passkeys, Geräte-Sessions, Profile, gespeicherte Projekte und Einstellungen für den Fernzugriff. Nur für dich lesbar.</td></tr>
          <tr><td><code>meta.json</code></td><td>Angeheftete Elemente, umbenannte Sessions und Projekt-Overrides.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Benachrichtigungseinstellungen, Web-Push-Abonnements und VAPID-Schlüssel.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chats, die ein Neustart mitten in einem Zug unterbrochen hat.</td></tr>
          <tr><td><code>icons/</code></td><td>Zwischengespeicherte Symbole von Plugins und Connectors.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token, mit dem die Desktop-App den Zustand für die Menüleiste liest.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Ausgabe des Hintergrunddienstes.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>liest</strong> die Session-Dateien von Claude Code und bearbeitet sie nie; angeheftete Elemente und
        Namen liegen in <code>meta.json</code>.
      </p>
      <h3>Umgebungsvariablen</h3>
      <table>
        <thead><tr><th>Variable</th><th>Standard</th><th>Bedeutung</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Wo CloudCC seine Daten speichert.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Dein Home-Ordner</td><td>Ordner, der nach <code>.claude*</code>-Profilen durchsucht wird.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Systemsprache</td><td>Sprache der CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Im Agent SDK enthalten</td><td>Pfad zum Claude-Code-Binary für Plugin-Befehle.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Nicht gesetzt</td><td>Verweigert in diesem Lauf das Installieren, Starten oder Stoppen des Hintergrunddienstes.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Nicht gesetzt</td><td>Gibt Serverfehler, Benachrichtigungsfehler und das stderr von Claude aus.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC gibt jedem, der sich anmeldet, ein Terminal auf deinem Computer. Es ist entsprechend gebaut:</p>
      <ul>
        <li><strong>Standardmäßig nur localhost.</strong> Lokales Netzwerk und Fernzugriff musst du selbst einschalten.</li>
        <li><strong>Einmaliger Einrichtungslink:</strong> Nur wer dein Terminal sieht, kann das Konto anlegen.</li>
        <li><strong>Passwörter:</strong> mindestens 6 Zeichen mit Buchstabe, Ziffer und Symbol, geprüft gegen gängige Passwörter und deinen Benutzernamen, gehasht mit Argon2id.</li>
        <li><strong>Passkeys</strong> (WebAuthn) und <strong>Zwei-Faktor</strong> mit jeder TOTP-App, dazu einmalig nutzbare Wiederherstellungscodes.</li>
        <li><strong>Sperre:</strong> 5 fehlgeschlagene Anmeldungen (Passwort oder Passkey) sperren die Anmeldung für 15 Minuten.</li>
        <li><strong>Geräte-Sessions:</strong> HttpOnly- und SameSite-Cookies mit 30 Tagen Laufzeit, in den Einstellungen aufgelistet und einzeln widerrufbar. Eine Passwortänderung meldet alle anderen Geräte ab.</li>
        <li><strong>Schutz vor Cross-Site-Angriffen:</strong> Anfragen, die etwas ändern, und WebSockets müssen von der CloudCC-Seite selbst kommen.</li>
        <li><strong>Dateien bleiben in den Projekten:</strong> Der Dateimanager lehnt Pfade außerhalb des Projekts ab, symbolische Links eingeschlossen.</li>
        <li><strong>Code läuft nur, wenn du es sagst:</strong> Das Installieren von Plugins oder Hinzufügen von stdio-MCP-Servern muss zuerst bestätigt werden.</li>
        <li><strong>Die Berechtigungen von Claude gelten weiter:</strong> Modi und die Regeln in deiner <code>settings.json</code> funktionieren wie in der CLI; Freigaben erscheinen einfach im Browser.</li>
      </ul>
      <p>Eine Sicherheitslücke gefunden? Siehe <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>Der Browser hat sich nicht geöffnet</h3>
      <p>Kopiere den im Terminal ausgegebenen Link. Verloren? Führe <code>cloudcc setup</code> aus.</p>
      <h3>Port 4317 ist bereits belegt</h3>
      <p>
        Führe <code>cloudcc start --port 4318</code> aus. Läuft CloudCC selbst bereits (zum Beispiel als Dienst), öffnet{' '}
        <code>cloudcc</code> es einfach. <code>cloudcc service status</code> zeigt, was installiert ist und läuft.
      </p>
      <h3>Ich habe mein Passwort vergessen oder mein Handy verloren</h3>
      <p>Führe auf dem Computer <code>cloudcc reset-password</code> aus. Das schaltet auch Zwei-Faktor aus und meldet alle Geräte ab.</p>
      <h3>„Nicht bei Claude angemeldet“ oder Authentifizierungsfehler in einem Chat</h3>
      <p>
        CloudCC nutzt deine bestehende Claude-Code-Anmeldung. Führe <code>claude</code> in einem Terminal aus und melde
        dich an (oder <code>/login</code>). Für ein zweites Profil führst du einmal{' '}
        <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> aus und meldest dich dort an.
      </p>
      <h3>Mein Handy erreicht die LAN-Adresse nicht</h3>
      <p>Schalte Lokales Netzwerk in den Einstellungen ein, prüfe, ob beide Geräte im selben WLAN sind, und erlaube Node.js (oder die CloudCC-App) in deiner Firewall.</p>
      <h3>Benachrichtigungen kommen auf dem Handy nicht an</h3>
      <p>Web Push braucht HTTPS (Tailscale oder eine eigene Domain). Auf iPhone und iPad funktioniert es nur in der App, die zum Home-Bildschirm hinzugefügt wurde. Sende eine Testbenachrichtigung unter Einstellungen › Benachrichtigungen.</p>
      <h3>Das Mikrofon ist blockiert</h3>
      <p>Browser erlauben das Mikrofon nur unter <code>https://</code>-Adressen oder auf <code>localhost</code>. Nutze Tailscale oder eine eigene Domain, oder öffne CloudCC direkt auf dem Computer.</p>
      <h3>Das Terminal öffnet sich unter macOS nicht</h3>
      <p>Installiere neu mit <code>npm i -g cloudcc</code>; CloudCC repariert die Berechtigungen des Terminal-Hilfsprogramms beim Start.</p>
      <h3>Der Dienst startet unter Linux nach einem Neustart nicht</h3>
      <p>Lingering hält Benutzerdienste ohne offene Sitzung am Laufen. Führe <code>loginctl enable-linger $USER</code> aus (es fragt eventuell einmal nach deinem Passwort).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Ist das ein offizielles Produkt von Anthropic?</h3>
      <p>
        Nein. CloudCC ist ein Community-Projekt und steht in keiner Verbindung zu Anthropic. Es nutzt das offizielle Claude
        Agent SDK und deine eigene Claude-Code-Anmeldung.
      </p>
      <h3>Kostet es etwas?</h3>
      <p>CloudCC ist kostenlos und Open Source. Deine Claude-Nutzung wird wie gewohnt über deinen Claude-Plan oder API-Schlüssel abgerechnet.</p>
      <h3>Läuft mein Code über einen CloudCC-Server?</h3>
      <p>
        Nein. CloudCC läuft auf deinem Computer. Nur was Claude Code ohnehin an Anthropic sendet, verlässt ihn. Mit
        Cloudflare oder Tailscale läuft der Datenverkehr verschlüsselt über dein eigenes Konto in deren Netzwerk, ohne einen
        CloudCC-Dienst dazwischen.
      </p>
      <h3>Kann ich es mit mehr als einem Claude-Konto nutzen?</h3>
      <p>Ja. Jeder <code>~/.claude*</code>-Ordner ist ein Profil, jede neue Session läuft mit dem Profil, das du wählst, und die Nutzungsseite zeigt die Limits jedes Plans.</p>
      <h3>Brauche ich die Desktop-App?</h3>
      <p>Nein. <code>npx cloudcc</code> gibt dir dasselbe CloudCC im Browser. Die App ergänzt ein Fenster, ein Symbol in der Menüleiste und native Benachrichtigungen und lässt sich ohne Node.js installieren.</p>
      <h3>Wo melde ich Fehler?</h3>
      <p>Eröffne ein Issue auf <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
