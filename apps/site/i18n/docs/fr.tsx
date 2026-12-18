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
  start: 'Premiers pas',
  use: 'Utiliser CloudCC',
  anywhere: 'Apps et accès',
  reference: 'Référence',
};

const toc: DocsContent['toc'] = {
  install: 'Installation',
  'first-run': 'Premier lancement',
  'sign-in': 'Connexion',
  home: 'Projets et chats',
  chat: 'Le chat',
  terminal: 'Terminaux',
  files: 'Fichiers',
  git: 'Git',
  plugins: 'Plugins, skills et connecteurs',
  'chrome-artifacts': 'Claude in Chrome et artifacts',
  accounts: 'Comptes et utilisation',
  notifications: 'Notifications',
  settings: 'Réglages et langues',
  desktop: 'App de bureau',
  phone: 'Sur votre téléphone',
  remote: 'Accès à distance',
  service: 'Service en arrière-plan',
  cli: 'Référence de la CLI',
  config: 'Configuration et données',
  security: 'Sécurité',
  troubleshooting: 'Dépannage',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentation',
    description:
      "Installez CloudCC, configurez-le, utilisez le chat, les terminaux, les fichiers et Git, accédez-y depuis votre téléphone ou votre propre domaine, et faites-le tourner comme service en arrière-plan sur macOS, Windows et Linux.",
  },
  eyebrow: 'Documentation',
  title: 'Documentation de CloudCC',
  onThisPage: 'Sur cette page',
  backHome: "Retour à l'accueil",
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC est un petit serveur qui tourne sur votre propre ordinateur, à côté de Claude Code. Il lit tous vos dossiers
        Claude Code (<code>~/.claude</code>, <code>~/.claude-work</code>…), classe les sessions en projets et en chats, et vous
        offre une app web complète : chat, terminaux, fichiers et Git. Ouvrez-la dans votre navigateur, dans l&apos;app de
        bureau ou sur votre téléphone. Votre code et vos conversations restent sur votre ordinateur : pas de compte CloudCC,
        pas de serveur CloudCC au milieu.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        Sur l&apos;ordinateur qui fait tourner CloudCC, il vous faut{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a> <strong>installé et connecté</strong> (lancez <code>claude</code> une fois
        dans un terminal). Choisissez ensuite une façon d&apos;installer CloudCC.
      </p>
      <h3>App de bureau (recommandé)</h3>
      <p>
        Téléchargez l&apos;app pour macOS, Windows ou Linux depuis la <a href="/fr/download/">page de téléchargement</a>.
        Elle installe tout ce dont elle a besoin, CloudCC compris, donc pas besoin de Node.js. Voir{' '}
        <a href="#desktop">App de bureau</a>.
      </p>
      <h3>Depuis le terminal avec npx</h3>
      <NpxBlock />
      <p>
        Nécessite Node.js 22 ou plus récent. CloudCC démarre, trouve vos dossiers Claude et ouvre la page de configuration
        dans votre navigateur. Pour l&apos;installer plutôt globalement :
      </p>
      <GlobalInstallBlock />
      <h3>Scripts d&apos;installation</h3>
      <p>macOS et Linux : vérifie la présence de Node.js 22+, installe CloudCC avec npm, puis le lance.</p>
      <CurlBlock />
      <p>Windows (PowerShell) : installe Node.js avec winget s&apos;il manque, puis CloudCC. CloudCC lui-même ne demande aucun droit administrateur.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>Au premier démarrage, CloudCC affiche un <strong>lien de configuration à usage unique</strong> et l&apos;ouvre dans votre navigateur :</p>
      <FirstRunBlock />
      <p>
        Grâce au jeton du lien, personne d&apos;autre sur votre réseau ne peut s&apos;approprier CloudCC avant vous. Vous
        avez perdu le lien ? Lancez <code>cloudcc setup</code>. Sur un ordinateur sans écran (par exemple via SSH), ouvrez le
        lien depuis un autre appareil grâce à un tunnel SSH :
      </p>
      <SshTunnelBlock />
      <p>La configuration prend environ deux minutes :</p>
      <ol>
        <li>
          <strong>Compte.</strong> Un nom d&apos;utilisateur et un mot de passe d&apos;au moins 6 caractères avec une lettre,
          un chiffre et un symbole. Il ne peut pas être un mot de passe courant ni votre nom d&apos;utilisateur. Il est stocké
          sous forme de hash Argon2id.
        </li>
        <li>
          <strong>Sécurité</strong> (facultatif). Ajoutez une passkey (Face ID, Touch ID, Windows Hello ou une clé de
          sécurité) et/ou des codes à deux facteurs depuis une app d&apos;authentification comme 1Password, Google
          Authenticator ou Authy. Avec la double authentification, vous recevez des codes de récupération à usage unique :
          gardez-les en lieu sûr. Vous pouvez aussi le faire plus tard dans les Réglages.
        </li>
        <li>
          <strong>Profils Claude.</strong> Chaque dossier <code>.claude*</code> contenant des sessions correspond à un compte
          Claude. Choisissez ceux à afficher, donnez-leur un nom et choisissez celui par défaut. Avec un seul profil, le
          sélecteur de profil reste masqué.
        </li>
        <li>
          <strong>Compte Git.</strong> CloudCC affiche l&apos;identité Git locale et la connexion à la CLI GitHub ou GitLab
          (<code>gh</code>, <code>glab</code>) qu&apos;il a trouvées, pour que vous puissiez faire des push, des pull et
          ouvrir des pull requests de partout.
        </li>
        <li>
          <strong>Toujours actif.</strong> Démarrer CloudCC à l&apos;ouverture de session (le bon service pour votre système
          est installé, sans mot de passe administrateur), garder l&apos;ordinateur éveillé pendant que Claude travaille, et
          ouvrir l&apos;accès sur votre réseau local.
        </li>
        <li>
          <strong>App de bureau</strong> (facultatif, affiché dans les navigateurs de bureau). Un lien pour télécharger
          l&apos;app, qui se connecte à ce même CloudCC.
        </li>
        <li>
          <strong>Terminé.</strong> Scannez le QR code avec votre téléphone pour y ouvrir CloudCC.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Mot de passe :</strong> connectez-vous avec votre nom d&apos;utilisateur et votre mot de passe.</li>
        <li>
          <strong>Double authentification :</strong> si elle est activée, CloudCC demande ensuite le code à 6 chiffres de
          votre app d&apos;authentification. Un code de récupération fonctionne aussi, une seule fois chacun.
        </li>
        <li>
          <strong>Passkeys :</strong> choisissez <strong>Se connecter avec une passkey</strong>. Les navigateurs
          n&apos;autorisent les passkeys que sur les adresses <code>https://</code> et sur <code>localhost</code>, et une
          passkey appartient à l&apos;adresse sur laquelle elle a été créée : ajoutez-en donc une pour chaque adresse que vous
          utilisez (par exemple votre adresse Tailscale et votre propre domaine). Sur une simple adresse LAN en{' '}
          <code>http://</code>, utilisez votre mot de passe.
        </li>
        <li>
          <strong>Dans l&apos;app de bureau :</strong> la fenêtre de l&apos;app ne peut pas utiliser les passkeys du système,
          donc <strong>Se connecter avec une passkey</strong> ouvre votre navigateur par défaut, vous confirmez là-bas, et le
          navigateur renvoie un code à usage unique à l&apos;app (valable 2 minutes). Le navigateur lui-même reste
          déconnecté. Ajoutez les nouvelles passkeys depuis un navigateur.
        </li>
      </ul>
      <p>
        Chaque appareil a sa propre session pendant 30 jours. Consultez et déconnectez les appareils dans{' '}
        <strong>Réglages › Sécurité</strong>. Mot de passe oublié ? Lancez <code>cloudcc reset-password</code> sur
        l&apos;ordinateur.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Accueil</strong> montre ce qui tourne en ce moment (une session qui vous attend est mise en évidence), les
        projets récents et les chats récents. <strong>Projets</strong>, <strong>Chats</strong> et <strong>En cours</strong>{' '}
        ont leur propre page, et <strong>Cmd/Ctrl+K</strong> cherche partout.
      </p>
      <ul>
        <li>
          Un <strong>projet</strong> est un dossier qui ressemble à du code : <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> et similaires.
          Les sessions des worktrees Claude Code sont regroupées sous leur projet principal. Épinglez, renommez ou
          reclassez n&apos;importe lequel.
        </li>
        <li>Un <strong>chat</strong> est une session démarrée ailleurs (votre dossier personnel, Téléchargements, dossiers temporaires).</li>
        <li>
          <strong>En cours</strong> liste les sessions démarrées dans CloudCC, celles qui tournent dans un terminal ou un IDE
          sur le même ordinateur, et les terminaux qui exécutent une commande.
        </li>
      </ul>
      <h3>Ajouter un projet</h3>
      <ul>
        <li><strong>Ouvrir un dossier</strong> de l&apos;ordinateur : parcourez jusqu&apos;à lui ou collez un chemin comme <code>~/code/app</code>.</li>
        <li>
          <strong>Cloner un dépôt :</strong> choisissez l&apos;un de vos dépôts GitHub (via la CLI GitHub, après{' '}
          <code>gh auth login</code>) ou collez n&apos;importe quelle URL git, https ou ssh.
        </li>
        <li><strong>Nouveau projet :</strong> un dossier vide, avec <code>git init</code> et un README si vous le souhaitez.</li>
      </ul>
      <p>
        Les nouveaux projets et les clones vont dans le <strong>Dossier des projets</strong>, que vous pouvez changer dans
        les Réglages. Dans une session, la barre du haut permet de passer entre <strong>Chat</strong>,{' '}
        <strong>Terminal</strong>, <strong>Fichiers</strong> et <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        Le chat reprend le style de l&apos;extension Claude Code pour VS Code. Chaque tour de Claude se lit comme une
        chronologie de lignes d&apos;outils discrètes, avec des diffs que vous pouvez ouvrir. Les sessions démarrées ici
        sont des sessions Claude Code ordinaires : elles apparaissent aussi dans la CLI et dans votre IDE.
      </p>
      <h3>La zone de message</h3>
      <ul>
        <li>
          <strong>Modèle :</strong> <strong>Par défaut</strong> laisse Claude Code choisir le modèle, ou choisissez Opus,
          Fable, Sonnet, Haiku et d&apos;autres modèles. Le même menu contient le curseur d&apos;<strong>effort</strong>{' '}
          (de Low à Max) et <strong>Ultracode</strong>, où Claude planifie le travail et lance des sous-agents pour
          l&apos;exécuter (sur les modèles qui le prennent en charge).
        </li>
        <li>
          <strong>Mode :</strong> <strong>Manuel</strong> demande avant les modifications et les commandes,{' '}
          <strong>Accepter modifs</strong> modifie les fichiers du projet sans demander, <strong>Plan</strong> explore et
          présente un plan avant de changer quoi que ce soit, et <strong>Auto</strong> exécute ce qu&apos;il juge peu risqué
          et bloque le reste. Cliquez sur le mode ou appuyez sur <strong>Shift+Tab</strong> pour le changer.
        </li>
        <li>
          <strong>Menu <code>/</code> :</strong> commandes et skills, avec les skills du projet en premier, plus joindre un
          fichier, compacter la conversation, exporter en Markdown, utilisation et plus encore.
        </li>
        <li><strong>Mentions <code>@</code> :</strong> tapez <code>@</code> pour mentionner un fichier du projet.</li>
        <li><strong>Pièces jointes :</strong> joignez des fichiers, ou collez et déposez des images.</li>
        <li>
          <strong>Dictée vocale :</strong> touchez le micro pour dicter. Choisissez la dictée de Claude Code ou celle de votre
          navigateur dans les Réglages. Les navigateurs n&apos;autorisent le micro qu&apos;en <code>https://</code> ou sur
          l&apos;ordinateur qui fait tourner CloudCC.
        </li>
        <li>Pendant que Claude travaille, vous pouvez continuer à écrire : le message est mis en file d&apos;attente. L&apos;utilisation du contexte de la session s&apos;affiche à côté de la zone.</li>
      </ul>
      <h3>Questions et autorisations</h3>
      <p>
        Quand Claude pose une question, elle s&apos;ancre au-dessus de la zone de message : choisissez une ou plusieurs
        réponses, tapez la vôtre ou ajoutez une note. Les demandes d&apos;autorisation proposent <strong>Autoriser</strong>,{' '}
        <strong>Toujours autoriser</strong> ou <strong>Refuser</strong>. Les règles d&apos;autorisation de votre{' '}
        <code>settings.json</code> Claude Code continuent de s&apos;appliquer.
      </p>
      <h3>Carte des agents et panneaux</h3>
      <p>
        La <strong>carte des agents</strong> montre chaque sous-agent en direct : ce qu&apos;il fait, combien de temps il a
        pris et les tokens qu&apos;il a utilisés, ainsi que la liste de tâches de Claude. D&apos;autres panneaux montrent
        l&apos;utilisation du forfait, l&apos;état de la session et le <code>CLAUDE.md</code> du projet.
      </p>
      <h3>Avis</h3>
      <p>
        Des avis dans le chat expliquent les limites (une limite de 5 heures ou hebdomadaire proche ou atteinte, et quand
        elle se réinitialise), les erreurs (Claude Code non connecté, surcharge, facturation) et pourquoi un tour
        s&apos;est arrêté. Si une session est ouverte dans une autre app sur l&apos;ordinateur, vous pouvez la suivre ici ;
        envoyer un message la poursuit depuis CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Chaque projet a ses propres terminaux : de vrais shells (PTY) qui vivent sur le serveur. Vous voyez les mêmes
        onglets sur chaque appareil, et ils continuent de tourner après la fermeture de la page. Ouvrez un nouveau terminal,
        un terminal dans un dossier, ou la CLI Claude Code.
      </p>
      <p>
        <strong>Ouvrir ce chat dans le CLI</strong> poursuit le chat actuel dans un onglet de terminal. Tant que Claude y
        tourne, le chat web est en lecture seule et affiche une barre <strong>Aller au Terminal</strong> ; il redevient
        modifiable quand vous quittez Claude dans le terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Parcourez les fichiers du projet et modifiez-les avec la coloration syntaxique (<strong>Cmd/Ctrl+S</strong>{' '}
        enregistre). Importez, téléchargez, renommez et supprimez. Le gestionnaire de fichiers n&apos;ouvre que des chemins
        à l&apos;intérieur du projet, liens symboliques compris.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Consultez les changements et les diffs, indexez des fichiers, et faites un commit avec un message que vous écrivez
        ou que Claude écrit pour vous. Changez de branche et créez-en, faites des pull et des push, lisez l&apos;historique
        et ouvrez une pull request. CloudCC utilise l&apos;identité Git et la connexion <code>gh</code> ou{' '}
        <code>glab</code> déjà présentes sur l&apos;ordinateur.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        La page <strong>Plugins</strong> gère ce que chaque profil Claude peut utiliser : plugins installés, marketplaces et
        leur catalogue, skills, et connecteurs MCP avec leur état. Activez-les partout ou pour un seul projet. Ajoutez des
        connecteurs personnalisés, modifiez des skills ou importez une skill en zip. Installer un plugin ou ajouter un
        connecteur qui exécute du code sur votre ordinateur demande toujours une confirmation d&apos;abord.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Les chats peuvent utiliser <strong>Claude in Chrome</strong> pour travailler dans votre navigateur et publier des{' '}
        <strong>artifacts Claude</strong> (pages, présentations et tableaux blancs dans votre compte claude.ai), comme dans la
        CLI et l&apos;extension VS Code. Activez ou désactivez chacun par profil dans{' '}
        <strong>Réglages › Profils Claude</strong>. Claude in Chrome suit le réglage de Claude Code, sauf si vous le
        définissez ici.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Chaque dossier <code>~/.claude*</code> est un profil, et chaque nouvelle session tourne avec le profil que vous
        choisissez. <strong>Compte et utilisation</strong> affiche les limites de chaque forfait (5 heures et hebdomadaire),
        les mêmes chiffres que <code>/usage</code> dans Claude Code. Pour ajouter un second compte, connectez-vous une fois à
        Claude Code avec un autre dossier de configuration :
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC vous prévient quand Claude a besoin d&apos;une autorisation, pose une question, termine ou s&apos;arrête sur
        une erreur, et, si vous le souhaitez, quand un sous-agent termine, qu&apos;une longue commande de terminal se termine
        ou que l&apos;utilisation approche d&apos;une limite. Choisissez les événements dans{' '}
        <strong>Réglages › Notifications</strong> et envoyez une notification de test depuis là.
      </p>
      <ul>
        <li><strong>Dans l&apos;app :</strong> des toasts, un compteur de non-lus dans le titre de l&apos;onglet et un point sur le favicon.</li>
        <li><strong>Dans le navigateur :</strong> des notifications système tant que la page est masquée.</li>
        <li>
          <strong>Web Push :</strong> envoyées de votre ordinateur à votre téléphone, même quand CloudCC y est fermé. Cela
          nécessite HTTPS, et sur iPhone et iPad cela fonctionne dans l&apos;app ajoutée à l&apos;écran d&apos;accueil.
        </li>
        <li><strong>App de bureau :</strong> des notifications natives, même quand la fenêtre est masquée.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Accès à distance :</strong> réseau local, Tailscale, domaine personnalisé ou votre propre proxy.</li>
        <li><strong>Sécurité :</strong> mot de passe, passkeys, double authentification et appareils connectés.</li>
        <li><strong>Notifications :</strong> événements et appareils.</li>
        <li><strong>Profils Claude :</strong> noms, profil par défaut, Claude in Chrome et artifacts.</li>
        <li><strong>Comptes Git</strong> et le <strong>Dossier des projets</strong>.</li>
        <li><strong>Toujours actif :</strong> démarrage à l&apos;ouverture de session et ordinateur gardé éveillé.</li>
        <li><strong>Apparence :</strong> thème Graphite, Ardoise, Zinc ou Clair, couleur d&apos;accent, taille de l&apos;interface et largeur du chat.</li>
        <li><strong>Langue</strong> et <strong>Dictée</strong>.</li>
      </ul>
      <p>
        CloudCC parle 11 langues dans l&apos;app, sur ce site et dans la CLI : anglais, portugais (Portugal et Brésil),
        espagnol, français, allemand, italien, japonais, coréen, chinois traditionnel et indonésien.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        L&apos;app de bureau pour macOS, Windows et Linux est une fenêtre native et une icône dans la barre des menus (ou la
        zone de notification) au-dessus du service en arrière-plan. Elle ne lance jamais un second serveur. Téléchargez-la
        depuis la <a href="/fr/download/">page de téléchargement</a>.
      </p>
      <h3>Cet ordinateur ou un autre</h3>
      <p>
        Au premier lancement, l&apos;app demande où tourne CloudCC et s&apos;en souvient. Changez-le plus tard avec{' '}
        <strong>Changer de connexion…</strong> dans le menu de l&apos;app ou l&apos;icône de la barre.
      </p>
      <ul>
        <li>
          <strong>Utiliser cet ordinateur.</strong> Sans CloudCC, l&apos;app installe le service en arrière-plan avec la
          copie de CloudCC incluse dans l&apos;app et ouvre la configuration dans sa fenêtre. Si CloudCC est déjà installé
          avec npm, l&apos;app trouve le service en cours d&apos;exécution et s&apos;y connecte, et demande avant de le
          passer à une copie plus récente fournie avec l&apos;app.
        </li>
        <li>
          <strong>Se connecter à un autre ordinateur.</strong> Saisissez l&apos;adresse d&apos;un CloudCC qui tourne
          ailleurs (une adresse Tailscale, votre propre domaine ou une adresse LAN comme{' '}
          <code>http://192.168.1.64:4317</code>). L&apos;app vérifie que CloudCC répond à cette adresse, vous avertit avant
          d&apos;utiliser un simple <code>http://</code> sur Internet, et vous vous connectez comme dans un navigateur. Rien
          n&apos;est installé sur cet ordinateur. Les adresses récentes sont gardées pour les réutiliser en un clic.
        </li>
      </ul>
      <h3>Icône de la barre et fenêtre</h3>
      <p>
        <strong>Fermer la fenêtre</strong> garde l&apos;app dans la barre et le service en marche, pour que votre téléphone
        puisse toujours joindre l&apos;ordinateur. L&apos;icône de la barre montre les chats en cours et les autorisations
        en attente, et permet de mettre en pause ou de reprendre le service, d&apos;ouvrir l&apos;app à l&apos;ouverture de
        session, de rechercher des mises à jour, de quitter l&apos;app, ou d&apos;arrêter le service et quitter. Les
        notifications sont natives, et cliquer sur l&apos;une d&apos;elles ramène la fenêtre.
      </p>
      <h3>Mises à jour</h3>
      <p>
        L&apos;app consulte les GitHub Releases. Sous Windows et avec l&apos;AppImage Linux, elle se met à jour sur place.
        Sur macOS, l&apos;app vous prévient quand une nouvelle version est disponible et ouvre la page de téléchargement. Le
        service continue de fonctionner après une mise à jour.
      </p>
      <h3>Premier lancement</h3>
      <p>Les builds ne sont pas encore signés, donc votre système demande une fois avant d&apos;ouvrir l&apos;app :</p>
      <ul>
        <li>
          <strong>macOS :</strong> clic droit sur CloudCC dans Applications › Ouvrir, puis de nouveau Ouvrir. Ou essayez de
          l&apos;ouvrir, puis allez dans Réglages Système › Confidentialité et sécurité › Ouvrir quand même. Ou lancez :
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows :</strong> si SmartScreen affiche « Windows a protégé votre ordinateur », cliquez sur Informations complémentaires › Exécuter quand même.</li>
        <li><strong>Linux :</strong> rendez l&apos;AppImage exécutable et lancez-la, ou installez le paquet deb :</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Il n&apos;y a pas d&apos;app dans les stores : CloudCC est une Progressive Web App. Ouvrez votre adresse CloudCC sur
        le téléphone et ajoutez-la à l&apos;écran d&apos;accueil pour avoir une icône et une app en plein écran.
      </p>
      <ul>
        <li><strong>iPhone et iPad :</strong> dans Safari, touchez Partager, puis Sur l&apos;écran d&apos;accueil.</li>
        <li><strong>Android :</strong> dans Chrome, ouvrez le menu, puis touchez Installer l&apos;application.</li>
      </ul>
      <p>
        En simple <code>http://</code> (par exemple une adresse LAN), l&apos;iPhone et l&apos;iPad installent quand même
        l&apos;app, mais les notifications, les passkeys et le micro nécessitent HTTPS, et Chrome sur Android n&apos;ajoute
        qu&apos;un raccourci du navigateur. Utilisez <a href="#remote">Tailscale ou un domaine personnalisé</a> pour HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC écoute toujours sur <code>127.0.0.1</code>. Choisissez comment y accéder autrement dans{' '}
        <strong>Réglages › Accès à distance</strong> :
      </p>
      <table>
        <thead><tr><th>Option</th><th>Il vous faut</th><th>Idéal pour</th></tr></thead>
        <tbody>
          <tr><td>Réseau local</td><td>Rien</td><td>Un téléphone sur le même Wi-Fi (QR code)</td></tr>
          <tr><td>Tailscale</td><td>L&apos;app Tailscale sur chaque appareil</td><td>Un accès HTTPS privé, sans domaine</td></tr>
          <tr><td>Domaine personnalisé (Cloudflare Tunnel)</td><td>Un domaine qui utilise le DNS de Cloudflare</td><td>Votre propre adresse depuis n&apos;importe quel navigateur, sans port ouvert</td></tr>
          <tr><td>Avancé</td><td>Votre propre reverse proxy</td><td>Un VPS existant, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Réseau local</h3>
      <p>
        Activez <strong>Réseau local</strong> et CloudCC écoute aussi sur votre adresse LAN (par exemple{' '}
        <code>http://192.168.1.42:4317</code>). Scannez le QR code avec votre téléphone. Localhost continue de fonctionner
        pendant que vous l&apos;activez ou le désactivez.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installez <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> sur l&apos;ordinateur et sur votre téléphone, connectez-vous
        aux deux avec le même compte, et choisissez <strong>Tailscale</strong>. CloudCC lance <code>tailscale serve</code>{' '}
        et vous donne une adresse HTTPS comme <code>https://my-pc.tail1234.ts.net</code> que seuls vos appareils peuvent
        joindre.
      </p>
      <h3>Domaine personnalisé avec Cloudflare Tunnel (guidé)</h3>
      <ol>
        <li>
          Installez <code>cloudflared</code> (sous Linux, utilisez les <a href={CLOUDFLARED_LINUX}>paquets Linux</a>) :
          <CloudflaredBlock />
        </li>
        <li>
          Le DNS de votre domaine doit être chez Cloudflare (le forfait gratuit suffit). Le domaine reste enregistré là où il
          est ; vous changez seulement ses serveurs de noms. Vérifiez que les enregistrements de votre site et de votre
          e-mail ont bien été repris.
        </li>
        <li>
          Dans CloudCC, choisissez <strong>Cloudflare Tunnel</strong>, connectez-vous à Cloudflare, choisissez le domaine et
          tapez un nom d&apos;hôte comme <code>claude.example.com</code>.
        </li>
      </ol>
      <p>CloudCC crée le tunnel et l&apos;enregistrement DNS, et garde le tunnel actif, y compris après un redémarrage. Aucun port n&apos;est ouvert sur votre routeur.</p>
      <h3>Avancé : votre propre proxy</h3>
      <p>Pointez n&apos;importe quel reverse proxy vers le port local et saisissez son adresse comme <strong>URL publique</strong>. Avec Caddy :</p>
      <CaddyBlock />
      <p>Vérifiez que le proxy transmet les WebSockets : les chats et les terminaux en ont besoin (Caddy et les versions récentes de nginx le font).</p>
      <p>
        <strong>Remarque :</strong> exposer CloudCC à Internet rend sa page de connexion publique. Utilisez un mot de passe
        robuste et ajoutez une passkey ou la double authentification.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC peut démarrer à l&apos;ouverture de session et redémarrer s&apos;il s&apos;arrête. La configuration le
        propose, ou lancez <code>cloudcc service install</code>. Il s&apos;installe <strong>pour votre utilisateur
        uniquement</strong>, donc il ne demande jamais de mot de passe administrateur.
      </p>
      <table>
        <thead><tr><th>Système</th><th>Comment il démarre</th><th>Garde éveillé avec</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tâche du Planificateur de tâches <code>CloudCC</code> à l&apos;ouverture de session (fenêtre masquée)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unité utilisateur systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Si vous avez lancé CloudCC avec <code>npx</code>, installer le service installe d&apos;abord CloudCC globalement,
        pour que le service ne dépende pas du cache temporaire de npm. Garder l&apos;ordinateur éveillé peut être désactivé
        dans les Réglages.
      </p>
      <h3>Après un redémarrage</h3>
      <p>
        Redémarrer CloudCC (ou l&apos;ordinateur) ferme les chats et les terminaux qui tournent dedans. Les chats qui étaient
        au milieu d&apos;un tour indiquent pourquoi Claude s&apos;est arrêté et affichent un bouton{' '}
        <strong>Continuer</strong>, et un message envoyé à un chat fermé par le redémarrage reprend la session au lieu
        d&apos;échouer.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Commande</th><th>Ce qu&apos;elle fait</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Démarre CloudCC (comme <code>cloudcc start</code>). S&apos;il tourne déjà sur le port, l&apos;ouvre simplement.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Démarre sur un port (4317 par défaut) et une adresse (<code>127.0.0.1</code> par défaut, ou <code>0.0.0.0</code> avec l&apos;accès au réseau local activé), sans ouvrir le navigateur si vous le souhaitez.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Affiche (et ouvre) le lien de configuration à usage unique.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Indique si CloudCC tourne.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Installe le service en arrière-plan et le démarre.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Supprime le service en arrière-plan.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Affiche l&apos;état du service.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Démarre le service en arrière-plan.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>L&apos;arrête (il redémarre à votre prochaine ouverture de session).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Définit un nouveau mot de passe. Désactive aussi la double authentification et déconnecte tous les appareils.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Aide pour une commande.</td></tr>
        </tbody>
      </table>
      <h3>Options globales</h3>
      <table>
        <thead><tr><th>Option</th><th>Ce qu&apos;elle fait</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Langue des messages : <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Affiche la version.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Affiche l&apos;aide.</td></tr>
        </tbody>
      </table>
      <p>
        Sans <code>--lang</code>, la CLI utilise <code>CLOUDCC_LANG</code>, puis <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> et la langue du système.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC garde ses propres données dans <code>~/.cloudcc</code> (ou <code>CLOUDCC_HOME</code>) :</p>
      <table>
        <thead><tr><th>Chemin</th><th>Contenu</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Compte (hash Argon2), passkeys, sessions des appareils, profils, projets enregistrés et réglages d&apos;accès à distance. Lisible uniquement par vous.</td></tr>
          <tr><td><code>meta.json</code></td><td>Épingles, sessions renommées et reclassements de projets.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Réglages des notifications, abonnements Web Push et clés VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chats qu&apos;un redémarrage a coupés au milieu d&apos;un tour.</td></tr>
          <tr><td><code>icons/</code></td><td>Icônes des plugins et des connecteurs en cache.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Jeton que l&apos;app de bureau utilise pour lire l&apos;état de l&apos;icône de la barre.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Sortie du service en arrière-plan.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>lit</strong> les fichiers de session de Claude Code et ne les modifie jamais ; les épingles et les
        noms sont stockés dans <code>meta.json</code>.
      </p>
      <h3>Variables d&apos;environnement</h3>
      <table>
        <thead><tr><th>Variable</th><th>Par défaut</th><th>Signification</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Où CloudCC stocke ses données.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Votre dossier personnel</td><td>Dossier analysé pour trouver les profils <code>.claude*</code>.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Langue du système</td><td>Langue de la CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Fourni avec l&apos;Agent SDK</td><td>Chemin du binaire Claude Code utilisé pour les commandes de plugins.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Non définie</td><td>Refuse d&apos;installer, de démarrer ou d&apos;arrêter le service en arrière-plan pendant cette exécution.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Non définie</td><td>Affiche les erreurs du serveur, les erreurs de notification et le stderr de Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC donne un terminal sur votre ordinateur à quiconque se connecte. Il est conçu en conséquence :</p>
      <ul>
        <li><strong>Localhost uniquement par défaut.</strong> Le réseau local et l&apos;accès à distance sont à activer vous-même.</li>
        <li><strong>Lien de configuration à usage unique :</strong> seule une personne qui voit votre terminal peut créer le compte.</li>
        <li><strong>Mots de passe :</strong> au moins 6 caractères avec une lettre, un chiffre et un symbole, comparés aux mots de passe courants et à votre nom d&apos;utilisateur, hashés avec Argon2id.</li>
        <li><strong>Passkeys</strong> (WebAuthn) et <strong>double authentification</strong> avec n&apos;importe quelle app TOTP, plus des codes de récupération à usage unique.</li>
        <li><strong>Verrouillage :</strong> 5 échecs de connexion (mot de passe ou passkey) bloquent la connexion pendant 15 minutes.</li>
        <li><strong>Sessions des appareils :</strong> cookies HttpOnly et SameSite de 30 jours, listés dans les Réglages et révocables un par un. Changer le mot de passe déconnecte tous les autres appareils.</li>
        <li><strong>Protection intersites :</strong> les requêtes qui modifient l&apos;état et les WebSockets doivent venir de la page CloudCC elle-même.</li>
        <li><strong>Les fichiers restent dans les projets :</strong> le gestionnaire de fichiers refuse les chemins hors du projet, liens symboliques compris.</li>
        <li><strong>Le code ne s&apos;exécute que si vous le décidez :</strong> installer des plugins ou ajouter des serveurs MCP stdio demande d&apos;abord une confirmation.</li>
        <li><strong>Les autorisations de Claude s&apos;appliquent toujours :</strong> les modes et les règles de votre <code>settings.json</code> fonctionnent comme dans la CLI ; les autorisations apparaissent simplement dans le navigateur.</li>
      </ul>
      <p>Vous avez trouvé une vulnérabilité ? Voir <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>Le navigateur ne s&apos;est pas ouvert</h3>
      <p>Copiez le lien affiché dans le terminal. Vous l&apos;avez perdu ? Lancez <code>cloudcc setup</code>.</p>
      <h3>Le port 4317 est déjà utilisé</h3>
      <p>
        Lancez <code>cloudcc start --port 4318</code>. Si CloudCC lui-même tourne déjà (par exemple comme service),{' '}
        <code>cloudcc</code> l&apos;ouvre simplement. <code>cloudcc service status</code> montre ce qui est installé et ce
        qui tourne.
      </p>
      <h3>J&apos;ai oublié mon mot de passe ou perdu mon téléphone</h3>
      <p>Sur l&apos;ordinateur, lancez <code>cloudcc reset-password</code>. Cela désactive aussi la double authentification et déconnecte tous les appareils.</p>
      <h3>« Non connecté à Claude » ou erreurs d&apos;authentification dans un chat</h3>
      <p>
        CloudCC utilise votre connexion Claude Code existante. Lancez <code>claude</code> dans un terminal et connectez-vous
        (ou <code>/login</code>). Pour un second profil, lancez une fois{' '}
        <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> et connectez-vous là.
      </p>
      <h3>Mon téléphone n&apos;arrive pas à joindre l&apos;adresse LAN</h3>
      <p>Activez Réseau local dans les Réglages, vérifiez que les deux appareils sont sur le même Wi-Fi, et autorisez Node.js (ou l&apos;app CloudCC) dans votre pare-feu.</p>
      <h3>Les notifications n&apos;arrivent pas sur mon téléphone</h3>
      <p>Web Push nécessite HTTPS (Tailscale ou un domaine personnalisé). Sur iPhone et iPad, cela ne fonctionne que dans l&apos;app ajoutée à l&apos;écran d&apos;accueil. Envoyez une notification de test depuis Réglages › Notifications.</p>
      <h3>Le micro est bloqué</h3>
      <p>Les navigateurs n&apos;autorisent le micro que sur les adresses <code>https://</code> ou sur <code>localhost</code>. Utilisez Tailscale ou un domaine personnalisé, ou ouvrez CloudCC sur l&apos;ordinateur lui-même.</p>
      <h3>Le terminal ne s&apos;ouvre pas sur macOS</h3>
      <p>Réinstallez avec <code>npm i -g cloudcc</code> ; CloudCC répare les permissions de l&apos;assistant du terminal au démarrage.</p>
      <h3>Le service ne démarre pas sous Linux après un redémarrage</h3>
      <p>Le lingering garde les services utilisateur actifs sans session ouverte. Lancez <code>loginctl enable-linger $USER</code> (il peut demander votre mot de passe une fois).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Est-ce un produit officiel d&apos;Anthropic ?</h3>
      <p>
        Non. CloudCC est un projet communautaire et n&apos;est pas affilié à Anthropic. Il utilise le Claude Agent SDK
        officiel et votre propre connexion Claude Code.
      </p>
      <h3>Est-ce payant ?</h3>
      <p>CloudCC est gratuit et open source. Votre utilisation de Claude est facturée comme d&apos;habitude par votre forfait Claude ou votre clé API.</p>
      <h3>Mon code passe-t-il par un serveur CloudCC ?</h3>
      <p>
        Non. CloudCC tourne sur votre ordinateur. Seul ce que Claude Code envoie déjà à Anthropic en sort. Avec Cloudflare
        ou Tailscale, le trafic passe par votre propre compte sur leur réseau, chiffré, sans service CloudCC entre les deux.
      </p>
      <h3>Puis-je l&apos;utiliser avec plusieurs comptes Claude ?</h3>
      <p>Oui. Chaque dossier <code>~/.claude*</code> est un profil, chaque nouvelle session tourne avec le profil que vous choisissez, et la page d&apos;utilisation affiche les limites de chaque forfait.</p>
      <h3>Ai-je besoin de l&apos;app de bureau ?</h3>
      <p>Non. <code>npx cloudcc</code> vous donne le même CloudCC dans votre navigateur. L&apos;app ajoute une fenêtre, une icône dans la barre et des notifications natives, et s&apos;installe sans Node.js.</p>
      <h3>Où signaler les bugs ?</h3>
      <p>Ouvrez une issue sur <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
