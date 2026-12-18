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
  start: 'Per iniziare',
  use: 'Usare CloudCC',
  anywhere: 'App e accesso',
  reference: 'Riferimento',
};

const toc: DocsContent['toc'] = {
  install: 'Installazione',
  'first-run': 'Primo avvio',
  'sign-in': 'Accesso',
  home: 'Progetti e chat',
  chat: 'La chat',
  terminal: 'Terminali',
  files: 'File',
  git: 'Git',
  plugins: 'Plugin, skill e connettori',
  'chrome-artifacts': 'Claude in Chrome e artefatti',
  accounts: 'Account e utilizzo',
  notifications: 'Notifiche',
  settings: 'Impostazioni e lingue',
  desktop: 'App desktop',
  phone: 'Sul telefono',
  remote: 'Accesso remoto',
  service: 'Servizio in background',
  cli: 'Riferimento CLI',
  config: 'Configurazione e dati',
  security: 'Sicurezza',
  troubleshooting: 'Risoluzione dei problemi',
  faq: 'Domande frequenti',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentazione',
    description:
      "Installa CloudCC, configuralo, usa la chat, i terminali, i file e Git, raggiungilo dal telefono o dal tuo dominio e fallo girare come servizio in background su macOS, Windows e Linux.",
  },
  eyebrow: 'Documentazione',
  title: 'Documentazione di CloudCC',
  onThisPage: 'In questa pagina',
  backHome: 'Torna alla home',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC è un piccolo server che gira sul tuo computer, accanto a Claude Code. Legge tutte le tue cartelle di Claude
        Code (<code>~/.claude</code>, <code>~/.claude-work</code>…), ordina le sessioni in progetti e chat e ti dà
        un&apos;app web completa: chat, terminali, file e Git. Aprilo nel browser, nell&apos;app desktop o sul telefono. Il
        tuo codice e le tue conversazioni restano sul tuo computer: non c&apos;è nessun account CloudCC e nessun server
        CloudCC in mezzo.
      </p>

      {/* ───────────── Per iniziare ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        Sul computer che esegue CloudCC ti serve{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a> <strong>installato e con l&apos;accesso effettuato</strong> (esegui{' '}
        <code>claude</code> una volta in un terminale). Poi scegli come installare CloudCC.
      </p>
      <h3>App desktop (consigliata)</h3>
      <p>
        Scarica l&apos;app per macOS, Windows o Linux dalla <a href="/it/download/">pagina dei download</a>. Installa tutto
        ciò che le serve, CloudCC compreso, quindi non ti serve Node.js. Vedi <a href="#desktop">App desktop</a>.
      </p>
      <h3>Dal terminale con npx</h3>
      <NpxBlock />
      <p>
        Richiede Node.js 22 o successivo. CloudCC si avvia, trova le tue cartelle di Claude e apre la pagina di
        configurazione nel browser. Per installarlo invece a livello globale:
      </p>
      <GlobalInstallBlock />
      <h3>Script di installazione</h3>
      <p>macOS e Linux: verifica che ci sia Node.js 22+, installa CloudCC con npm e lo avvia.</p>
      <CurlBlock />
      <p>Windows (PowerShell): installa Node.js con winget se manca, poi CloudCC. CloudCC non richiede diritti di amministratore.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>Al primo avvio CloudCC stampa un <strong>link di configurazione monouso</strong> e lo apre nel browser:</p>
      <FirstRunBlock />
      <p>
        Il token nel link impedisce a chiunque altro sulla tua rete di prendere possesso di CloudCC prima di te. Hai perso
        il link? Esegui <code>cloudcc setup</code>. Su un computer senza schermo (per esempio via SSH), apri il link da un
        altro dispositivo tramite un tunnel SSH:
      </p>
      <SshTunnelBlock />
      <p>La configurazione richiede circa due minuti:</p>
      <ol>
        <li>
          <strong>Account.</strong> Un nome utente e una password di almeno 6 caratteri con una lettera, un numero e un
          simbolo. Non può essere una password comune né il tuo nome utente. Viene salvata come hash Argon2id.
        </li>
        <li>
          <strong>Sicurezza</strong> (facoltativo). Aggiungi una passkey (Face ID, Touch ID, Windows Hello o una chiave di
          sicurezza) e/o i codici a due fattori di un&apos;app di autenticazione come 1Password, Google Authenticator o
          Authy. Con l&apos;autenticazione a due fattori ricevi codici di recupero monouso: conservali in un posto sicuro.
          Puoi farlo anche più tardi in Impostazioni.
        </li>
        <li>
          <strong>Profili Claude.</strong> Ogni cartella <code>.claude*</code> con sessioni è un account Claude. Scegli
          quali mostrare, dai loro un nome e scegli quello predefinito. Con un solo profilo, il selettore dei profili resta
          nascosto.
        </li>
        <li>
          <strong>Account Git.</strong> CloudCC mostra l&apos;identità Git locale e l&apos;accesso alla CLI di GitHub o
          GitLab (<code>gh</code>, <code>glab</code>) che ha trovato, così puoi fare push, pull e aprire pull request da
          ovunque.
        </li>
        <li>
          <strong>Sempre attivo.</strong> Avvia CloudCC all&apos;accesso (viene installato il servizio giusto per il tuo
          sistema, senza password di amministratore), tieni il computer sveglio mentre Claude lavora e apri l&apos;accesso
          sulla rete locale.
        </li>
        <li>
          <strong>App desktop</strong> (facoltativo, mostrato nei browser desktop). Un link per scaricare l&apos;app, che si
          collega a questo stesso CloudCC.
        </li>
        <li>
          <strong>Fatto.</strong> Scansiona il codice QR con il telefono per aprire CloudCC lì.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Password:</strong> accedi con nome utente e password.</li>
        <li>
          <strong>Due fattori:</strong> se è attivo, CloudCC chiede poi il codice a 6 cifre della tua app di
          autenticazione. In alternativa funziona un codice di recupero, una volta ciascuno.
        </li>
        <li>
          <strong>Passkey:</strong> scegli <strong>Accedi con una passkey</strong>. I browser consentono le passkey solo
          sugli indirizzi <code>https://</code> e su <code>localhost</code>, e una passkey appartiene all&apos;indirizzo su
          cui è stata creata, quindi aggiungine una per ogni indirizzo che usi (per esempio l&apos;indirizzo Tailscale e il
          tuo dominio). Su un semplice indirizzo LAN <code>http://</code>, usa la password.
        </li>
        <li>
          <strong>Nell&apos;app desktop:</strong> la finestra dell&apos;app non può usare le passkey del sistema, quindi{' '}
          <strong>Accedi con una passkey</strong> apre il browser predefinito, confermi lì e il browser restituisce
          all&apos;app un codice monouso (valido per 2 minuti). Il browser in sé resta senza accesso. Aggiungi nuove passkey
          da un browser.
        </li>
      </ul>
      <p>
        Ogni dispositivo ha la sua sessione per 30 giorni. Vedi e disconnetti i dispositivi in{' '}
        <strong>Impostazioni › Sicurezza</strong>. Hai dimenticato la password? Esegui <code>cloudcc reset-password</code>{' '}
        sul computer.
      </p>

      {/* ───────────── Usare CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Home</strong> mostra ciò che è in esecuzione ora (una sessione che ti aspetta viene evidenziata), i progetti
        recenti e le chat recenti. <strong>Progetti</strong>, <strong>Chat</strong> e <strong>In esecuzione</strong> hanno
        le loro pagine, e <strong>Cmd/Ctrl+K</strong> cerca ovunque.
      </p>
      <ul>
        <li>
          Un <strong>progetto</strong> è una cartella che sembra codice: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> e simili. Le
          sessioni nei worktree di Claude Code sono raggruppate sotto il loro progetto principale. Puoi fissare, rinominare o
          riclassificare ognuno di essi.
        </li>
        <li>Una <strong>chat</strong> è una sessione avviata altrove (la tua cartella home, Download, cartelle temporanee).</li>
        <li>
          <strong>In esecuzione</strong> elenca le sessioni avviate in CloudCC, quelle in esecuzione in un terminale o in un
          IDE sullo stesso computer e i terminali che stanno eseguendo un comando.
        </li>
      </ul>
      <h3>Aggiungere un progetto</h3>
      <ul>
        <li><strong>Apri una cartella</strong> del computer: sfoglia fino a trovarla o incolla un percorso come <code>~/code/app</code>.</li>
        <li>
          <strong>Clona un repository:</strong> scegli uno dei tuoi repository GitHub (tramite la CLI di GitHub, dopo{' '}
          <code>gh auth login</code>) o incolla qualsiasi URL git, https o ssh.
        </li>
        <li><strong>Nuovo progetto:</strong> una cartella vuota, con <code>git init</code> e un README se vuoi.</li>
      </ul>
      <p>
        I nuovi progetti e i cloni finiscono nella <strong>Cartella dei progetti</strong>, che puoi cambiare in
        Impostazioni. Dentro una sessione, la barra in alto passa tra <strong>Chat</strong>, <strong>Terminale</strong>,{' '}
        <strong>File</strong> e <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        La chat è disegnata come l&apos;estensione di Claude Code per VS Code. Ogni turno di Claude si legge come una
        sequenza di righe discrete degli strumenti, con diff che puoi aprire. Le sessioni che avvii qui sono normali
        sessioni di Claude Code, quindi compaiono anche nella CLI e nel tuo IDE.
      </p>
      <h3>La casella del messaggio</h3>
      <ul>
        <li>
          <strong>Modello:</strong> <strong>Predefinito</strong> lascia scegliere il modello a Claude Code, oppure scegli
          Opus, Fable, Sonnet, Haiku e altri modelli. Lo stesso menu contiene il cursore dell&apos;<strong>impegno</strong>{' '}
          (da Low a Max) e <strong>Ultracode</strong>, con cui Claude pianifica il lavoro ed esegue sub-agenti per
          svolgerlo (sui modelli che lo supportano).
        </li>
        <li>
          <strong>Modalità:</strong> <strong>Manuale</strong> chiede prima di modifiche e comandi,{' '}
          <strong>Accetta modifiche</strong> modifica i file del progetto senza chiedere, <strong>Piano</strong> esplora e
          presenta un piano prima di cambiare qualsiasi cosa, e <strong>Auto</strong> esegue ciò che giudica a basso rischio
          e blocca il resto. Fai clic sulla modalità o premi <strong>Shift+Tab</strong> per cambiarla.
        </li>
        <li>
          <strong>Menu <code>/</code>:</strong> comandi e skill, con le skill del progetto per prime, più allega, compatta la
          conversazione, esporta in Markdown, utilizzo e altro.
        </li>
        <li><strong>Menzioni con <code>@</code>:</strong> digita <code>@</code> per menzionare un file del progetto.</li>
        <li><strong>Allegati:</strong> allega file, oppure incolla e trascina immagini.</li>
        <li>
          <strong>Dettatura vocale:</strong> tocca il microfono per dettare. In Impostazioni scegli la dettatura di Claude
          Code o quella del browser. I browser consentono il microfono solo su <code>https://</code> o sul computer che
          esegue CloudCC.
        </li>
        <li>Mentre Claude lavora puoi continuare a scrivere: il messaggio va in coda. L&apos;uso del contesto della sessione è mostrato accanto alla casella.</li>
      </ul>
      <h3>Domande e approvazioni</h3>
      <p>
        Quando Claude fa una domanda, questa compare sopra la casella del messaggio: scegli una o più risposte, scrivi la
        tua o aggiungi una nota. Le approvazioni degli strumenti offrono <strong>Consenti</strong>,{' '}
        <strong>Consenti sempre</strong> o <strong>Rifiuta</strong>. Le regole dei permessi nel{' '}
        <code>settings.json</code> di Claude Code continuano a valere.
      </p>
      <h3>Mappa degli agenti e pannelli</h3>
      <p>
        La <strong>mappa degli agenti</strong> mostra ogni sub-agente in tempo reale: cosa sta facendo, quanto ha impiegato
        e i token usati, più l&apos;elenco delle attività di Claude. Altri pannelli mostrano l&apos;utilizzo del piano, lo
        stato della sessione e il <code>CLAUDE.md</code> del progetto.
      </p>
      <h3>Avvisi</h3>
      <p>
        Gli avvisi nella chat spiegano i limiti (un limite di 5 ore o settimanale vicino o raggiunto, e quando si
        azzera), gli errori (Claude Code senza accesso, sovraccarico, fatturazione) e perché un turno si è fermato. Se una
        sessione è aperta in un&apos;altra app del computer, puoi seguirla qui; inviando un messaggio la continui da
        CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Ogni progetto ha i suoi terminali: shell vere (PTY) che vivono sul server. Vedi le stesse schede su ogni dispositivo
        e continuano a girare dopo che chiudi la pagina. Apri un nuovo terminale, un terminale in una cartella o la CLI di
        Claude Code.
      </p>
      <p>
        <strong>Apri questa chat nella CLI</strong> continua la chat corrente in una scheda del terminale. Mentre Claude è in
        esecuzione lì, la chat web è in sola lettura e mostra una barra <strong>Vai al Terminale</strong>; torna modificabile
        quando esci da Claude nel terminale.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Sfoglia i file del progetto e modificali con l&apos;evidenziazione della sintassi (<strong>Cmd/Ctrl+S</strong>{' '}
        salva). Carica, scarica, rinomina ed elimina. Il file manager apre solo percorsi all&apos;interno del progetto, link
        simbolici compresi.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Vedi modifiche e diff, metti i file in stage e fai commit con un messaggio scritto da te o da Claude per te. Cambia
        e crea branch, fai pull e push, leggi la cronologia e apri una pull request. CloudCC usa l&apos;identità Git e
        l&apos;accesso a <code>gh</code> o <code>glab</code> già presenti sul computer.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        La pagina <strong>Plugin</strong> gestisce ciò che ogni profilo Claude può usare: plugin installati, marketplace e il
        loro catalogo, skill e connettori MCP con il loro stato. Attivali ovunque o solo per un progetto. Aggiungi connettori
        personalizzati, modifica le skill o carica una skill come zip. Installare un plugin o aggiungere un connettore che
        esegue codice sul tuo computer richiede sempre una conferma prima.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Le chat possono usare <strong>Claude in Chrome</strong> per lavorare nel tuo browser e pubblicare{' '}
        <strong>artefatti di Claude</strong> (pagine, slide e lavagne nel tuo account claude.ai), come nella CLI e
        nell&apos;estensione per VS Code. Attiva o disattiva ciascuno per profilo in{' '}
        <strong>Impostazioni › Profili Claude</strong>. Claude in Chrome segue l&apos;impostazione di Claude Code, a meno che
        tu non la cambi qui.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Ogni cartella <code>~/.claude*</code> è un profilo, e ogni nuova sessione gira con il profilo che scegli.{' '}
        <strong>Account e utilizzo</strong> mostra i limiti di ogni piano (di 5 ore e settimanale), gli stessi numeri di{' '}
        <code>/usage</code> in Claude Code. Per aggiungere un secondo account, accedi una volta a Claude Code con
        un&apos;altra cartella di configurazione:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC ti avvisa quando Claude ha bisogno di un&apos;approvazione, fa una domanda, finisce o si ferma con un errore
        e, se vuoi, quando un sub-agente finisce, termina un comando lungo nel terminale o l&apos;utilizzo si avvicina a un
        limite. Scegli gli eventi in <strong>Impostazioni › Notifiche</strong> e invia una prova da lì.
      </p>
      <ul>
        <li><strong>Nell&apos;app:</strong> avvisi a comparsa, un contatore dei non letti nel titolo della scheda e un punto sulla favicon.</li>
        <li><strong>Nel browser:</strong> notifiche di sistema mentre la pagina è nascosta.</li>
        <li>
          <strong>Web Push:</strong> inviate dal tuo computer al tuo telefono, anche con CloudCC chiuso lì. Richiede HTTPS e,
          su iPhone e iPad, funziona nell&apos;app aggiunta alla schermata Home.
        </li>
        <li><strong>App desktop:</strong> notifiche native, anche con la finestra nascosta.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Accesso remoto:</strong> rete locale, Tailscale, dominio personalizzato o il tuo proxy.</li>
        <li><strong>Sicurezza:</strong> password, passkey, due fattori e dispositivi connessi.</li>
        <li><strong>Notifiche:</strong> eventi e dispositivi.</li>
        <li><strong>Profili Claude:</strong> nomi, profilo predefinito, Claude in Chrome e artefatti.</li>
        <li><strong>Account Git</strong> e la <strong>Cartella dei progetti</strong>.</li>
        <li><strong>Sempre attivo:</strong> avvio all&apos;accesso e computer sempre sveglio.</li>
        <li><strong>Aspetto:</strong> tema Grafite, Ardesia, Zinco o Chiaro, colore di accento, dimensione dell&apos;interfaccia e larghezza della chat.</li>
        <li><strong>Lingua</strong> e <strong>Dettatura</strong>.</li>
      </ul>
      <p>
        CloudCC parla 11 lingue nell&apos;app, in questo sito e nella CLI: inglese, portoghese (Portogallo e Brasile),
        spagnolo, francese, tedesco, italiano, giapponese, coreano, cinese tradizionale e indonesiano.
      </p>

      {/* ───────────── App e accesso ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        L&apos;app desktop per macOS, Windows e Linux è una finestra nativa e un&apos;icona nella barra delle applicazioni
        (barra dei menu) sopra il servizio in background. Non avvia mai un secondo server. Scaricala dalla{' '}
        <a href="/it/download/">pagina dei download</a>.
      </p>
      <h3>Questo computer o un altro</h3>
      <p>
        Al primo avvio l&apos;app chiede dove gira CloudCC e se lo ricorda. Puoi cambiarlo in seguito con{' '}
        <strong>Cambia connessione…</strong> nel menu dell&apos;app o nella barra.
      </p>
      <ul>
        <li>
          <strong>Usa questo computer.</strong> Se CloudCC non c&apos;è ancora, l&apos;app installa il servizio in background
          con la copia di CloudCC inclusa nell&apos;app e apre la configurazione nella sua finestra. Se CloudCC è già
          installato con npm, l&apos;app trova il servizio in esecuzione e si collega a esso, e chiede prima di passarlo a
          una copia più recente dell&apos;app.
        </li>
        <li>
          <strong>Connettiti a un altro computer.</strong> Inserisci l&apos;indirizzo di un CloudCC che gira altrove (un
          indirizzo Tailscale, il tuo dominio o un indirizzo LAN come <code>http://192.168.1.64:4317</code>). L&apos;app
          verifica che CloudCC risponda lì, avvisa prima di usare un semplice <code>http://</code> su internet, e accedi
          come in un browser. Su questo computer non viene installato nulla. Gli indirizzi recenti vengono salvati per
          riusarli con un clic.
        </li>
      </ul>
      <h3>Barra e finestra</h3>
      <p>
        <strong>Chiudere la finestra</strong> lascia l&apos;app nella barra e il servizio in esecuzione, così il tuo
        telefono può ancora raggiungere il computer. La barra mostra le chat in esecuzione e le approvazioni in attesa, e ti
        permette di mettere in pausa o riprendere il servizio, aprire all&apos;accesso, cercare aggiornamenti, chiudere
        l&apos;app, oppure fermare il servizio e uscire. Le notifiche sono native e un clic su una riporta in primo piano la
        finestra.
      </p>
      <h3>Aggiornamenti</h3>
      <p>
        L&apos;app controlla GitHub Releases. Su Windows e con l&apos;AppImage di Linux si aggiorna da sola. Su macOS
        l&apos;app ti avvisa quando esce una nuova versione e apre la pagina dei download. Il servizio continua a funzionare
        dopo un aggiornamento.
      </p>
      <h3>Primo avvio</h3>
      <p>Le build non sono ancora firmate, quindi il sistema chiede una volta prima di aprire l&apos;app:</p>
      <ul>
        <li>
          <strong>macOS:</strong> fai clic destro su CloudCC in Applicazioni › Apri, poi di nuovo Apri. Oppure prova ad
          aprirla, poi vai in Impostazioni di Sistema › Privacy e sicurezza › Apri comunque. Oppure esegui:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li>
          <strong>Windows:</strong> se SmartScreen dice &quot;PC protetto da Windows&quot;, fai clic su Ulteriori
          informazioni › Esegui comunque.
        </li>
        <li><strong>Linux:</strong> rendi eseguibile l&apos;AppImage e avviala, oppure installa il deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Non c&apos;è un&apos;app negli store: CloudCC è una Progressive Web App. Apri il tuo indirizzo CloudCC sul telefono e
        aggiungilo alla schermata Home per avere un&apos;icona e un&apos;app a schermo intero.
      </p>
      <ul>
        <li><strong>iPhone e iPad:</strong> in Safari, tocca Condividi, poi Aggiungi alla schermata Home.</li>
        <li><strong>Android:</strong> in Chrome, apri il menu e tocca Installa app.</li>
      </ul>
      <p>
        Con un semplice <code>http://</code> (per esempio un indirizzo LAN), iPhone e iPad installano comunque l&apos;app,
        ma notifiche, passkey e microfono richiedono HTTPS, e Chrome su Android aggiunge solo una scorciatoia del browser.
        Usa <a href="#remote">Tailscale o un dominio personalizzato</a> per avere HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC è sempre in ascolto su <code>127.0.0.1</code>. Scegli in quali altri modi raggiungerlo in{' '}
        <strong>Impostazioni › Accesso remoto</strong>:
      </p>
      <table>
        <thead><tr><th>Opzione</th><th>Ti serve</th><th>Ideale per</th></tr></thead>
        <tbody>
          <tr><td>Rete locale</td><td>Niente</td><td>Un telefono sulla stessa Wi-Fi (codice QR)</td></tr>
          <tr><td>Tailscale</td><td>L&apos;app Tailscale su ogni dispositivo</td><td>Accesso HTTPS privato, senza dominio</td></tr>
          <tr><td>Dominio personalizzato (Cloudflare Tunnel)</td><td>Un dominio con DNS su Cloudflare</td><td>Il tuo indirizzo da qualsiasi browser, senza porte aperte</td></tr>
          <tr><td>Avanzato</td><td>Il tuo reverse proxy</td><td>Un VPS che hai già, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Rete locale</h3>
      <p>
        Attiva <strong>Rete locale</strong> e CloudCC si mette in ascolto anche sul tuo indirizzo LAN (per esempio{' '}
        <code>http://192.168.1.42:4317</code>). Scansiona il codice QR con il telefono. Localhost continua a funzionare
        mentre la attivi o disattivi.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installa <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> sul computer e sul telefono, accedi su entrambi con lo stesso
        account e scegli <strong>Tailscale</strong>. CloudCC esegue <code>tailscale serve</code> e ti dà un indirizzo HTTPS
        come <code>https://my-pc.tail1234.ts.net</code> raggiungibile solo dai tuoi dispositivi.
      </p>
      <h3>Dominio personalizzato con Cloudflare Tunnel (guidato)</h3>
      <ol>
        <li>
          Installa <code>cloudflared</code> (su Linux, usa i <a href={CLOUDFLARED_LINUX}>pacchetti per Linux</a>):
          <CloudflaredBlock />
        </li>
        <li>
          Il DNS del tuo dominio deve essere su Cloudflare (basta il piano gratuito). Il dominio resta registrato dove si
          trova; cambi solo i suoi nameserver. Verifica che i record del sito web e della posta siano stati importati.
        </li>
        <li>
          In CloudCC, scegli <strong>Dominio personalizzato</strong>, accedi a Cloudflare, scegli il dominio e digita un nome
          host come <code>claude.example.com</code>.
        </li>
      </ol>
      <p>CloudCC crea il tunnel e il record DNS e mantiene il tunnel attivo, anche dopo un riavvio. Sul router non viene aperta nessuna porta.</p>
      <h3>Avanzato: usa il tuo proxy</h3>
      <p>Punta un qualsiasi reverse proxy alla porta locale e inserisci il suo indirizzo come <strong>URL pubblico</strong>. Con Caddy:</p>
      <CaddyBlock />
      <p>Assicurati che il proxy inoltri i WebSocket: chat e terminali ne hanno bisogno (Caddy e le versioni recenti di nginx lo fanno).</p>
      <p>
        <strong>Nota:</strong> esporre CloudCC su internet rende pubblica la sua pagina di accesso. Usa una password robusta
        e aggiungi una passkey o l&apos;autenticazione a due fattori.
      </p>

      {/* ───────────── Riferimento ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC può avviarsi quando accedi e ripartire se si ferma. La configurazione iniziale lo propone, oppure esegui{' '}
        <code>cloudcc service install</code>. Si installa <strong>solo per il tuo utente</strong>, quindi non chiede mai una
        password di amministratore.
      </p>
      <table>
        <thead><tr><th>Sistema</th><th>Come si avvia</th><th>Tiene sveglio con</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Attività <code>CloudCC</code> dell&apos;Utilità di pianificazione all&apos;accesso (finestra nascosta)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unità utente systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Se hai avviato CloudCC con <code>npx</code>, l&apos;installazione del servizio installa prima CloudCC a livello
        globale, così il servizio non dipende dalla cache temporanea di npm. Tenere sveglio il computer si può disattivare
        in Impostazioni.
      </p>
      <h3>Dopo un riavvio</h3>
      <p>
        Riavviare CloudCC (o il computer) chiude le chat e i terminali in esecuzione al suo interno. Le chat che erano a metà
        di un turno mostrano perché Claude si è fermato e un pulsante <strong>Continua</strong>, e un messaggio inviato a una
        chat chiusa dal riavvio riprende la sessione invece di fallire.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>Cosa fa</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Avvia CloudCC (come <code>cloudcc start</code>). Se è già in esecuzione sulla porta, lo apre e basta.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Avvia su una porta (predefinita 4317) e un indirizzo (predefinito <code>127.0.0.1</code>, o <code>0.0.0.0</code> con l&apos;accesso dalla rete locale attivo), senza aprire il browser se vuoi.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Stampa (e apre) il link di configurazione monouso.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Indica se CloudCC è in esecuzione.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Installa il servizio in background e lo avvia.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Rimuove il servizio in background.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Mostra lo stato del servizio.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Avvia il servizio in background.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Lo ferma (ripartirà al prossimo accesso).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Imposta una nuova password. Disattiva anche l&apos;autenticazione a due fattori e disconnette tutti i dispositivi.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Guida di un comando.</td></tr>
        </tbody>
      </table>
      <h3>Opzioni globali</h3>
      <table>
        <thead><tr><th>Opzione</th><th>Cosa fa</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Lingua dei messaggi: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Stampa la versione.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Mostra la guida.</td></tr>
        </tbody>
      </table>
      <p>
        Senza <code>--lang</code>, la CLI usa <code>CLOUDCC_LANG</code>, poi <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> e le impostazioni locali del sistema.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC tiene i propri dati in <code>~/.cloudcc</code> (o <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Percorso</th><th>Contenuto</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Account (hash Argon2), passkey, sessioni dei dispositivi, profili, progetti salvati e impostazioni di accesso remoto. Leggibile solo da te.</td></tr>
          <tr><td><code>meta.json</code></td><td>Elementi fissati, sessioni rinominate e modifiche ai progetti.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Impostazioni delle notifiche, iscrizioni Web Push e chiavi VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chat interrotte da un riavvio a metà di un turno.</td></tr>
          <tr><td><code>icons/</code></td><td>Icone di plugin e connettori in cache.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token che l&apos;app desktop usa per leggere lo stato della barra.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Output del servizio in background.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>legge</strong> i file di sessione di Claude Code e non li modifica mai; elementi fissati e nomi sono
        salvati in <code>meta.json</code>.
      </p>
      <h3>Variabili d&apos;ambiente</h3>
      <table>
        <thead><tr><th>Variabile</th><th>Predefinito</th><th>Significato</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Dove CloudCC salva i suoi dati.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>La tua cartella home</td><td>Cartella in cui cercare i profili <code>.claude*</code>.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Lingua del sistema</td><td>Lingua della CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Quello incluso nell&apos;Agent SDK</td><td>Percorso del binario di Claude Code usato per i comandi dei plugin.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Non impostata</td><td>Rifiuta di installare, avviare o fermare il servizio in background in questa esecuzione.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Non impostata</td><td>Stampa gli errori del server, gli errori delle notifiche e lo stderr di Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC dà a chi accede un terminale sul tuo computer. È progettato tenendone conto:</p>
      <ul>
        <li><strong>Solo localhost per impostazione predefinita.</strong> Rete locale e accesso remoto vanno attivati da te.</li>
        <li><strong>Link di configurazione monouso:</strong> solo chi vede il tuo terminale può creare l&apos;account.</li>
        <li><strong>Password:</strong> almeno 6 caratteri con una lettera, un numero e un simbolo, confrontate con le password comuni e con il tuo nome utente, con hash Argon2id.</li>
        <li><strong>Passkey</strong> (WebAuthn) e <strong>autenticazione a due fattori</strong> con qualsiasi app TOTP, più codici di recupero monouso.</li>
        <li><strong>Blocco:</strong> 5 accessi falliti (password o passkey) bloccano l&apos;accesso per 15 minuti.</li>
        <li><strong>Sessioni per dispositivo:</strong> cookie HttpOnly e SameSite di 30 giorni, elencati in Impostazioni e revocabili uno per uno. Cambiare la password disconnette tutti gli altri dispositivi.</li>
        <li><strong>Protezione cross-site:</strong> le richieste che modificano lo stato e i WebSocket devono provenire dalla pagina di CloudCC stessa.</li>
        <li><strong>I file restano nei progetti:</strong> il file manager rifiuta i percorsi fuori dal progetto, link simbolici compresi.</li>
        <li><strong>Il codice gira solo quando lo dici tu:</strong> installare plugin o aggiungere server MCP stdio richiede prima una conferma.</li>
        <li><strong>I permessi di Claude restano validi:</strong> le modalità e le regole del tuo <code>settings.json</code> funzionano come nella CLI; le approvazioni compaiono semplicemente nel browser.</li>
      </ul>
      <p>Hai trovato una vulnerabilità? Vedi <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>Il browser non si è aperto</h3>
      <p>Copia il link stampato nel terminale. L&apos;hai perso? Esegui <code>cloudcc setup</code>.</p>
      <h3>La porta 4317 è già in uso</h3>
      <p>
        Esegui <code>cloudcc start --port 4318</code>. Se CloudCC stesso è già in esecuzione (per esempio come servizio),{' '}
        <code>cloudcc</code> lo apre e basta. <code>cloudcc service status</code> mostra cosa è installato e in esecuzione.
      </p>
      <h3>Ho dimenticato la password o perso il telefono</h3>
      <p>Sul computer, esegui <code>cloudcc reset-password</code>. Disattiva anche l&apos;autenticazione a due fattori e disconnette tutti i dispositivi.</p>
      <h3>&quot;Accesso a Claude non effettuato&quot; o errori di autenticazione in una chat</h3>
      <p>
        CloudCC usa l&apos;accesso a Claude Code che hai già. Esegui <code>claude</code> in un terminale e accedi (oppure{' '}
        <code>/login</code>). Per un secondo profilo, esegui <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> una volta
        e accedi lì.
      </p>
      <h3>Il telefono non raggiunge l&apos;indirizzo LAN</h3>
      <p>Attiva Rete locale in Impostazioni, verifica che entrambi i dispositivi siano sulla stessa Wi-Fi e consenti Node.js (o l&apos;app CloudCC) nel firewall.</p>
      <h3>Le notifiche non arrivano sul telefono</h3>
      <p>Web Push richiede HTTPS (Tailscale o un dominio personalizzato). Su iPhone e iPad funziona solo nell&apos;app aggiunta alla schermata Home. Invia una prova da Impostazioni › Notifiche.</p>
      <h3>Il microfono è bloccato</h3>
      <p>I browser consentono il microfono solo su indirizzi <code>https://</code> o su <code>localhost</code>. Usa Tailscale o un dominio personalizzato, oppure apri CloudCC sul computer stesso.</p>
      <h3>Il terminale non si apre su macOS</h3>
      <p>Reinstalla con <code>npm i -g cloudcc</code>; all&apos;avvio CloudCC ripara i permessi dell&apos;helper del terminale.</p>
      <h3>Il servizio non parte su Linux dopo un riavvio</h3>
      <p>Il lingering mantiene attivi i servizi utente senza una sessione aperta. Esegui <code>loginctl enable-linger $USER</code> (potrebbe chiedere la password una volta).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>È un prodotto ufficiale di Anthropic?</h3>
      <p>
        No. CloudCC è un progetto della community e non è affiliato ad Anthropic. Usa il Claude Agent SDK ufficiale e il
        tuo accesso a Claude Code.
      </p>
      <h3>Costa qualcosa?</h3>
      <p>CloudCC è gratuito e open source. L&apos;utilizzo di Claude viene fatturato come sempre dal tuo piano Claude o dalla tua chiave API.</p>
      <h3>Il mio codice passa da un server CloudCC?</h3>
      <p>
        No. CloudCC gira sul tuo computer. Ne esce solo ciò che Claude Code invia già ad Anthropic. Con Cloudflare o
        Tailscale, il traffico passa cifrato attraverso il tuo account sulla loro rete, senza nessun servizio CloudCC in
        mezzo.
      </p>
      <h3>Posso usarlo con più di un account Claude?</h3>
      <p>Sì. Ogni cartella <code>~/.claude*</code> è un profilo, ogni nuova sessione gira con il profilo che scegli e la pagina dell&apos;utilizzo mostra i limiti di ogni piano.</p>
      <h3>Mi serve l&apos;app desktop?</h3>
      <p>No. <code>npx cloudcc</code> ti dà lo stesso CloudCC nel browser. L&apos;app aggiunge una finestra, un&apos;icona nella barra e notifiche native, e si installa senza Node.js.</p>
      <h3>Dove segnalo i bug?</h3>
      <p>Apri una issue su <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
