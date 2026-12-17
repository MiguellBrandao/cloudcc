import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · votre propre cloud pour Claude Code',
    description:
      'Interface web open source pour Claude Code qui tourne sur votre ordinateur. Ouvrez vos projets, chats, sessions en direct, terminal, fichiers et Git depuis votre téléphone, votre portable ou votre propre domaine. Une seule commande : npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code web', 'Claude Code sur mobile', 'Claude Code à distance', 'auto-hébergé', 'agent de code IA', 'terminal', 'cloudcc'],
  },
  nav: {
    features: 'Fonctionnalités',
    how: 'Fonctionnement',
    remote: 'Accès à distance',
    docs: 'Documentation',
    star: 'Une étoile sur GitHub',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    main: 'Principal',
    mobile: 'Mobile',
    language: 'Langue',
  },
  install: {
    label: 'Méthode d’installation',
    npxHint: 'Nécessite Node.js 22 ou plus récent. Ouvre votre navigateur une fois prêt.',
    curlHint: 'Vérifie la présence de Node.js, puis installe et lance CloudCC.',
    psHint: 'PowerShell. Aucun droit administrateur requis.',
    copy: 'Copier',
    copied: 'Copié',
    copyCommand: 'Copier la commande',
  },
  hero: {
    badge: 'Open source · pour Claude Code · macOS, Windows et Linux',
    title1: 'Votre propre cloud',
    title2: 'pour Claude Code.',
    lead: 'Tourne sur votre ordinateur. Ouvrez vos projets, chats et sessions en direct depuis votre téléphone, votre portable ou votre propre domaine.',
    docs: 'Lire la documentation',
  },
  mock: {
    projects: 'Projets',
    running: 'En cours',
    task: 'Codes promo au paiement',
    user: 'Ajoute des codes promo au paiement. Pour l’instant, uniquement des remises en pourcentage.',
    claude: 'Je vais appliquer la remise à chaque article et lancer les tests.',
    passed: '8 réussis',
    composer: 'Demandez à Claude… / pour les commandes, @ pour les fichiers',
  },
  features: {
    eyebrow: 'Fonctionnalités',
    title: 'Tout ce que fait Claude Code. Désormais dans le navigateur.',
    chat: ['Chat complet', 'Modèles, effort de raisonnement, modes Auto, Plan, Accept edits et Manual. Pièces jointes, commandes slash, consommation de tokens.'],
    shell: ['Un vrai terminal', 'La CLI Claude dans un vrai terminal, avec des onglets et une rangée de touches pour le clavier du téléphone.'],
    projects: ['Projets et chats', 'Lit tous vos dossiers .claude et sépare automatiquement les projets des chats isolés.'],
    files: ['Gestionnaire de fichiers', 'Parcourez, modifiez, importez et téléchargez des fichiers dans n’importe quel projet.'],
    git: ['Gestion de versions', 'Diffs, commits, branches, push et pull avec votre compte GitHub ou GitLab.'],
    phone: ['Pensé pour le téléphone', 'S’installe comme une app : approuver une commande depuis le canapé tient en un geste.'],
  },
  how: {
    eyebrow: 'Fonctionnement',
    title: 'Une commande. Ensuite, vous l’oubliez.',
    run: {
      title: '1. Lancez-le',
      body: 'Trouve vos dossiers Claude et ouvre de lui-même la page de configuration dans votre navigateur.',
      found: '2 profils · 34 projets',
      listening: 'En écoute sur localhost:4317',
      opening: 'Ouverture du navigateur…',
    },
    setup: {
      title: '2. Configurez-le dans le navigateur',
      body: 'Un assistant rapide : compte, profils Claude, Git et accès à distance.',
      account: 'Compte et mot de passe',
      github: 'GitHub connecté',
      twoFactor: 'Double authentification (facultative)',
    },
    always: {
      title: '3. Toujours actif',
      body: 'S’enregistre comme service natif en arrière-plan sur macOS, Windows ou Linux.',
      login: 'Démarre à l’ouverture de session',
    },
  },
  remote: {
    eyebrow: 'Accès à distance',
    title: 'Aucun port ouvert. Votre propre domaine.',
    lead: 'Choisissez comment joindre votre ordinateur. CloudCC s’occupe du tunnel, du certificat et de la connexion.',
    lan: ['Réseau local', 'Même Wi-Fi, scannez un QR code'],
    tailscale: ['Tailscale', 'Réseau privé pour vos appareils, sans domaine'],
    domain: ['Domaine personnalisé', 'Cloudflare Tunnel avec votre domaine, HTTPS automatique'],
    proxy: ['Avancé : votre propre proxy', 'Caddy, nginx, un VPS… pointez-le vers le port local'],
    free: 'gratuit',
    recommended: 'recommandé',
    manual: 'manuel',
  },
  cta: {
    title: 'Opérationnel en 30 secondes.',
    docs: 'Lire la documentation',
  },
  footer: {
    legal: '© 2026 CloudCC · Licence MIT · Projet communautaire, non affilié à Anthropic.',
    docs: 'Documentation',
    changelog: 'Nouveautés',
  },
};

export default dict;
