import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · il tuo cloud personale per Claude Code',
    description:
      'Interfaccia web open source per Claude Code che gira sul tuo computer. Apri progetti, chat, sessioni dal vivo, terminale, file e Git dal telefono, dal portatile o dal tuo dominio. Un solo comando: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code web', 'Claude Code su smartphone', 'Claude Code da remoto', 'self-hosted', 'agente di programmazione IA', 'terminale', 'cloudcc'],
  },
  nav: {
    features: 'Funzionalità',
    how: 'Come funziona',
    remote: 'Accesso remoto',
    docs: 'Documentazione',
    star: 'Una stella su GitHub',
    openMenu: 'Apri menu',
    closeMenu: 'Chiudi menu',
    main: 'Principale',
    mobile: 'Mobile',
    language: 'Lingua',
  },
  install: {
    label: 'Metodo di installazione',
    npxHint: 'Richiede Node.js 22 o successivo. Apre il browser quando è pronto.',
    curlHint: 'Controlla che ci sia Node.js, poi installa e avvia CloudCC.',
    psHint: 'PowerShell. Non servono diritti di amministratore.',
    copy: 'Copia',
    copied: 'Copiato',
    copyCommand: 'Copia comando',
  },
  hero: {
    badge: 'Open source · per Claude Code · macOS, Windows e Linux',
    title1: 'Il tuo cloud personale',
    title2: 'per Claude Code.',
    lead: 'Gira sul tuo computer. Apri progetti, chat e sessioni dal vivo dal telefono, dal portatile o dal tuo dominio.',
    docs: 'Leggi la documentazione',
  },
  mock: {
    projects: 'Progetti',
    running: 'In esecuzione',
    task: 'Codici sconto al checkout',
    user: 'Aggiungi i codici sconto al checkout. Per ora solo sconti in percentuale.',
    claude: 'Applico lo sconto a ogni articolo e lancio i test.',
    passed: '8 superati',
    composer: 'Chiedi a Claude… / per i comandi, @ per i file',
  },
  features: {
    eyebrow: 'Funzionalità',
    title: 'Tutto quello che fa Claude Code. Ora nel browser.',
    chat: ['Chat completa', 'Modelli, livello di ragionamento, modalità Auto, Plan, Accept edits e Manual. Allegati, comandi slash, consumo di token.'],
    shell: ['Terminale vero', 'La CLI di Claude in un terminale reale, con schede e una riga di tasti per la tastiera del telefono.'],
    projects: ['Progetti e chat', 'Legge ogni tua cartella .claude e separa in automatico i progetti dalle chat sparse.'],
    files: ['File manager', 'Sfoglia, modifica, carica e scarica file in qualsiasi progetto.'],
    git: ['Controllo versione', 'Diff, commit, branch, push e pull con il tuo account GitHub o GitLab.'],
    phone: ['Pensato per il telefono', 'Si installa come un’app, così approvare un comando dal divano richiede un tocco.'],
  },
  how: {
    eyebrow: 'Come funziona',
    title: 'Un comando. Poi te ne dimentichi.',
    run: {
      title: '1. Avvialo',
      body: 'Trova le tue cartelle di Claude e apre da solo la pagina di configurazione nel browser.',
      found: '2 profili · 34 progetti',
      listening: 'In esecuzione su localhost:4317',
      opening: 'Apro il browser…',
    },
    setup: {
      title: '2. Configuralo nel browser',
      body: 'Una procedura guidata breve: account, profili di Claude, Git e accesso remoto.',
      account: 'Account e password',
      github: 'GitHub collegato',
      twoFactor: 'Due fattori (facoltativo)',
    },
    always: {
      title: '3. Sempre attivo',
      body: 'Si registra come servizio nativo in background su macOS, Windows o Linux.',
      login: 'Parte quando accedi',
    },
  },
  remote: {
    eyebrow: 'Accesso remoto',
    title: 'Nessuna porta aperta. Il tuo dominio.',
    lead: 'Scegli come raggiungere il tuo computer. CloudCC gestisce tunnel, certificato e accesso.',
    lan: ['Rete locale', 'Stessa Wi-Fi, scansiona un codice QR'],
    tailscale: ['Tailscale', 'Rete privata per i tuoi dispositivi, senza dominio'],
    domain: ['Dominio personale', 'Cloudflare Tunnel con il tuo dominio, HTTPS automatico'],
    proxy: ['Avanzato: il tuo proxy', 'Caddy, nginx, una VPS… puntalo sulla porta locale'],
    free: 'gratis',
    recommended: 'consigliato',
    manual: 'manuale',
  },
  cta: {
    title: 'Operativo in 30 secondi.',
    docs: 'Leggi la documentazione',
  },
  footer: {
    legal: '© 2026 CloudCC · Licenza MIT · Progetto della community, non affiliato ad Anthropic.',
    docs: 'Documentazione',
    changelog: 'Novità',
  },
};

export default dict;
