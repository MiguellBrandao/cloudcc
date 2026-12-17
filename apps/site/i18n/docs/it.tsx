import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Installazione',
  desktop: 'App desktop',
  'first-run': 'Primo avvio',
  onboarding: 'Configurazione iniziale',
  using: 'Usare CloudCC',
  remote: 'Accesso remoto',
  service: 'Servizio in background',
  cli: 'Riferimento CLI',
  security: 'Modello di sicurezza',
  troubleshooting: 'Risoluzione dei problemi',
  faq: 'Domande frequenti',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentazione',
    description: 'Installa CloudCC, configuralo, raggiungilo da ovunque e fallo girare come servizio in background su macOS, Windows e Linux.',
  },
  eyebrow: 'Documentazione',
  title: 'Documentazione di CloudCC',
  onThisPage: 'In questa pagina',
  backHome: 'Torna alla home',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC è un piccolo server che gira sul tuo computer e ti dà un’interfaccia web completa per Claude Code: progetti, chat,
        sessioni dal vivo, un terminale vero, file e Git. Lo apri dal telefono, dal portatile o dal tuo dominio.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Ti serve <strong>Claude Code installato e con l’accesso effettuato</strong> sullo stesso computer (esegui <code>claude</code> una
        volta in un terminale). Scegli una di queste opzioni:
      </p>
      <h3>npx (consigliato)</h3>
      <NpxBlock />
      <p>Richiede Node.js 22 o successivo. Esegue l’ultima versione senza installare nulla a livello globale.</p>
      <h3>Script per macOS / Linux</h3>
      <CurlBlock />
      <p>Controlla che ci sia Node.js 22+, installa il pacchetto <code>cloudcc</code> a livello globale con npm e lo avvia.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Installa Node.js con winget se manca, poi CloudCC. CloudCC non richiede diritti di amministratore.</p>
      <h3>Installazione globale</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC è disponibile anche come app per macOS, Windows e Linux: una finestra nativa e un&apos;icona nella barra sopra
        il servizio in background. Scaricala dalla <a href="/it/download/">pagina dei download</a>.
      </p>
      <ul>
        <li><strong>Ancora senza CloudCC:</strong> l&apos;app installa il servizio in background con la sua copia di CloudCC, poi apre la configurazione nella sua finestra. Non serve Node.js.</li>
        <li><strong>CloudCC già installato con npm:</strong> l&apos;app trova il servizio in esecuzione e si collega.</li>
        <li><strong>Chiudendo la finestra</strong> CloudCC resta nella barra (la barra dei menu su macOS), così il telefono raggiunge ancora il computer.</li>
      </ul>
      <h3>Primo avvio</h3>
      <p>L&apos;app non è ancora firmata, quindi il sistema chiede una volta prima di aprirla:</p>
      <ul>
        <li><strong>macOS:</strong> fai clic destro su CloudCC in Applicazioni › Apri, poi di nuovo Apri. Oppure aprila una volta e vai in Impostazioni di Sistema › Privacy e sicurezza › Apri comunque.</li>
        <li><strong>Windows:</strong> se SmartScreen dice &quot;PC protetto da Windows&quot;, fai clic su Ulteriori informazioni › Esegui comunque.</li>
        <li><strong>Linux:</strong> rendi eseguibile l&apos;AppImage (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) e avviala, oppure installa il deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Quando il server è pronto, CloudCC <strong>apre da solo il browser</strong> su{' '}
        <code>http://localhost:4317/setup?token=…</code>. Il token compare nel terminale e vale una sola volta: nessun altro nella tua
        rete può prendersi la configurazione prima di te.
      </p>
      <p>
        Su una macchina senza schermo (per esempio via SSH) il browser non può aprirsi, quindi il link di configurazione viene solo
        stampato. Aprilo da un altro dispositivo con un tunnel SSH: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Account</strong>: nome utente e password (almeno 12 caratteri, non comune né trapelata, diversa dal nome utente). Salvata come hash Argon2.</li>
        <li><strong>Due fattori</strong> (facoltativo): un’app di autenticazione con codici a 6 cifre. Puoi saltarlo e attivarlo più tardi nelle Impostazioni.</li>
        <li><strong>Profili di Claude</strong>: ogni cartella <code>~/.claude*</code> con sessioni è un account. Scegli quali mostrare e dai loro un nome. Con un solo profilo, il selettore dei profili resta nascosto.</li>
        <li><strong>Account Git</strong>: CloudCC legge la tua identità Git locale e l’accesso della CLI di GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Sempre attivo</strong>: avvio insieme al computer, niente sospensione mentre Claude lavora e scelta dell’accesso remoto. Il sistema operativo viene rilevato sulla macchina, così si installa il servizio giusto.</li>
        <li><strong>Fatto</strong>: scansiona il codice QR per aprire CloudCC sul telefono.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li>I <strong>progetti</strong> sono cartelle che sembrano codice (una cartella <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Hanno chat, file e controllo versione.</li>
        <li>Le <strong>chat</strong> sono sessioni avviate altrove (cartella home, Download, cartelle temporanee).</li>
        <li><strong>In esecuzione</strong> mostra le sessioni avviate in CloudCC e quelle che girano in un terminale o in un IDE sullo stesso computer.</li>
        <li><strong>Archivio</strong> nasconde le sessioni dalle viste principali. I file <code>.jsonl</code> originali non vengono mai modificati.</li>
        <li>Dentro una sessione passi tra <strong>Chat</strong> (modello, ragionamento, modalità dei permessi, allegati, comandi slash, approvazioni), <strong>Terminale</strong> (un terminale vero), <strong>File</strong> e <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Di default CloudCC è in ascolto su <code>127.0.0.1:4317</code>. Scegli come raggiungerlo dall’esterno:</p>
      <table>
        <thead><tr><th>Opzione</th><th>Cosa ti serve</th><th>Ideale per</th></tr></thead>
        <tbody>
          <tr><td>Rete locale</td><td>Niente</td><td>Un telefono sulla stessa Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>L’app Tailscale su ogni dispositivo</td><td>Accesso privato, senza dominio</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Un dominio con DNS su Cloudflare</td><td>Il tuo indirizzo da qualsiasi browser</td></tr>
          <tr><td>Avanzato</td><td>Il tuo reverse proxy</td><td>Una VPS che hai già, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guidato)</h3>
      <ol>
        <li>Installa <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> o il gestore di pacchetti della tua distribuzione Linux).</li>
        <li>In Impostazioni › Accesso remoto, scegli <strong>Dominio personale</strong> e accedi a Cloudflare. Seleziona il dominio.</li>
        <li>Scrivi l’indirizzo che vuoi, per esempio <code>claude.yourdomain.com</code>. CloudCC crea il tunnel e il record DNS e lo avvia.</li>
      </ol>
      <p>
        <strong>Nameserver:</strong> il piano gratuito di Cloudflare richiede che il DNS del tuo dominio sia su Cloudflare. Il dominio
        resta registrato dov’è (Hostinger, GoDaddy…); cambi solo i suoi nameserver. Cloudflare importa i record DNS esistenti, ma
        controlla che ci siano anche quelli del sito e della posta.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installa Tailscale sul computer e sul telefono e accedi con lo stesso account. In Impostazioni › Accesso remoto scegli{' '}
        <strong>Tailscale</strong>: CloudCC esegue <code>tailscale serve</code> e ti dà un indirizzo HTTPS come{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Avanzato: il tuo proxy</h3>
      <p>Punta un qualsiasi reverse proxy sulla porta locale e incolla l’indirizzo pubblico in <strong>URL pubblico</strong>. Con Caddy:</p>
      <CaddyBlock />
      <p>Assicurati che il proxy inoltri i WebSocket (Caddy e le versioni recenti di nginx lo fanno).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC si installa solo per il tuo utente, quindi non chiede mai la password di amministratore.</p>
      <table>
        <thead><tr><th>Sistema</th><th>Come si avvia</th><th>Resta sveglio con</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent in <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Attività <code>CloudCC</code> dell’Utilità di pianificazione all’accesso</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unità utente systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>Cosa fa</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Avvia il server (comando predefinito).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Stampa un nuovo link di configurazione monouso.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Gestisce il servizio in background.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Imposta una nuova password dal terminale.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Stampa la versione.</td></tr>
        </tbody>
      </table>
      <p>I dati stanno in <code>~/.cloudcc</code> (configurazione, indice delle sessioni, log).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Chiunque abbia effettuato l’accesso può eseguire comandi sul tuo computer. Tratta la password come una chiave SSH.</li>
        <li>Di default solo localhost. Rete locale e tunnel si attivano esplicitamente.</li>
        <li>Le password sono salvate con hash Argon2; l’accesso si blocca per 15 minuti dopo 5 tentativi falliti.</li>
        <li>Autenticazione a due fattori TOTP facoltativa e sessioni per dispositivo che puoi chiudere da remoto.</li>
        <li>Il file manager apre solo cartelle di progetti noti.</li>
        <li>Le modalità dei permessi di Claude Code e le regole del tuo <code>settings.json</code> restano valide; le approvazioni compaiono nel browser.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>«Claude Code non ha effettuato l’accesso»</h3>
      <p>Esegui <code>claude</code> in un terminale sullo stesso computer e accedi, poi ricarica CloudCC.</p>
      <h3>La porta 4317 è occupata</h3>
      <p>Avvia su un’altra porta: <code>cloudcc start --port 4400</code>.</p>
      <h3>Il telefono non raggiunge l’indirizzo della rete locale</h3>
      <p>Attiva Rete locale nelle Impostazioni, controlla che entrambi i dispositivi siano sulla stessa Wi-Fi e consenti Node.js nel firewall.</p>
      <h3>Il terminale non si apre su macOS</h3>
      <p>Reinstalla con <code>npm i -g cloudcc</code>; all’avvio CloudCC ripara i permessi dell’helper del terminale.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>È un prodotto ufficiale di Anthropic?</h3>
      <p>No. CloudCC è un progetto della community e non è affiliato ad Anthropic.</p>
      <h3>Il mio codice esce dal computer?</h3>
      <p>Solo quello che Claude Code invia già ad Anthropic. CloudCC gira in locale; con un tunnel, il traffico passa dal tuo account Cloudflare o Tailscale.</p>
      <h3>Funziona con più account Claude?</h3>
      <p>Sì. Ogni cartella <code>~/.claude*</code> è un profilo, e le nuove sessioni usano il profilo che scegli.</p>
      <h3>Dove segnalo i bug?</h3>
      <p>
        Apri una issue su <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
