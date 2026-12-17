import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Installation',
  desktop: 'App de bureau',
  'first-run': 'Premier lancement',
  onboarding: 'Configuration initiale',
  using: 'Utiliser CloudCC',
  remote: 'Accès à distance',
  service: 'Service en arrière-plan',
  cli: 'Référence de la CLI',
  security: 'Modèle de sécurité',
  troubleshooting: 'Dépannage',
  faq: 'FAQ',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentation',
    description: 'Installez CloudCC, configurez-le, accédez-y de partout et faites-le tourner comme service en arrière-plan sur macOS, Windows et Linux.',
  },
  eyebrow: 'Documentation',
  title: 'Documentation de CloudCC',
  onThisPage: 'Sur cette page',
  backHome: 'Retour à l’accueil',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC est un petit serveur qui tourne sur votre ordinateur et vous offre une interface web complète pour Claude Code :
        projets, chats, sessions en direct, un vrai terminal, fichiers et Git. Vous l’ouvrez depuis votre téléphone, votre portable
        ou votre propre domaine.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Il vous faut <strong>Claude Code installé et connecté</strong> sur le même ordinateur (lancez <code>claude</code> une fois
        dans un terminal). Choisissez l’une de ces méthodes :
      </p>
      <h3>npx (recommandé)</h3>
      <NpxBlock />
      <p>Nécessite Node.js 22 ou plus récent. Lance la dernière version sans rien installer globalement.</p>
      <h3>Script macOS / Linux</h3>
      <CurlBlock />
      <p>Vérifie la présence de Node.js 22+, installe le paquet <code>cloudcc</code> globalement avec npm, puis le lance.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Installe Node.js avec winget s’il manque, puis CloudCC. CloudCC lui-même ne demande aucun droit administrateur.</p>
      <h3>Installation globale</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC existe aussi en app pour macOS, Windows et Linux : une fenêtre native et une icône dans la barre, au-dessus
        du service en arrière-plan. Téléchargez-la depuis la <a href="/fr/download/">page de téléchargement</a>.
      </p>
      <ul>
        <li><strong>Pas encore de CloudCC :</strong> l&apos;app installe le service en arrière-plan avec sa propre copie de CloudCC, puis ouvre la configuration dans sa fenêtre. Pas besoin de Node.js.</li>
        <li><strong>CloudCC déjà installé avec npm :</strong> l&apos;app trouve le service en cours et s&apos;y connecte.</li>
        <li><strong>Fermer la fenêtre</strong> garde CloudCC dans la barre (la barre des menus sur macOS), votre téléphone peut donc toujours joindre votre ordinateur.</li>
      </ul>
      <h3>Premier lancement</h3>
      <p>L&apos;app n&apos;est pas encore signée, votre système demande donc une fois avant de l&apos;ouvrir :</p>
      <ul>
        <li><strong>macOS :</strong> clic droit sur CloudCC dans Applications › Ouvrir, puis Ouvrir à nouveau. Ou ouvrez-la une fois, puis allez dans Réglages Système › Confidentialité et sécurité › Ouvrir quand même.</li>
        <li><strong>Windows :</strong> si SmartScreen affiche « Windows a protégé votre ordinateur », cliquez sur Informations complémentaires › Exécuter quand même.</li>
        <li><strong>Linux :</strong> rendez l&apos;AppImage exécutable (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) et lancez-la, ou installez le deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Dès que le serveur est prêt, CloudCC <strong>ouvre votre navigateur de lui-même</strong> sur{' '}
        <code>http://localhost:4317/setup?token=…</code>. Le jeton s’affiche dans votre terminal et ne sert qu’une fois : personne
        d’autre sur votre réseau ne peut s’approprier la configuration avant vous.
      </p>
      <p>
        Sur une machine sans écran (en SSH par exemple), le navigateur ne peut pas s’ouvrir : le lien de configuration est seulement
        affiché. Ouvrez-le depuis un autre appareil via un tunnel SSH : <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Compte</strong> : nom d’utilisateur et mot de passe (12 caractères ou plus, ni courant ni divulgué, différent du nom d’utilisateur). Stocké sous forme de hash Argon2.</li>
        <li><strong>Double authentification</strong> (facultative) : une app d’authentification avec des codes à 6 chiffres. Vous pouvez l’ignorer et l’activer plus tard dans les Réglages.</li>
        <li><strong>Profils Claude</strong> : chaque dossier <code>~/.claude*</code> contenant des sessions correspond à un compte. Choisissez ceux à afficher et nommez-les. Avec un seul profil, le sélecteur de profil reste masqué.</li>
        <li><strong>Compte Git</strong> : CloudCC lit votre identité Git locale et la connexion de la CLI GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Toujours actif</strong> : démarrage avec l’ordinateur, mise en veille empêchée pendant que Claude travaille, et choix de l’accès à distance. Le système d’exploitation est détecté sur la machine, le bon service est donc installé.</li>
        <li><strong>Terminé</strong> : scannez le QR code pour ouvrir CloudCC sur votre téléphone.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li>Les <strong>projets</strong> sont des dossiers qui ressemblent à du code (un dossier <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Ils ont des chats, des fichiers et la gestion de versions.</li>
        <li>Les <strong>chats</strong> sont des sessions lancées ailleurs (dossier personnel, Téléchargements, dossiers temporaires).</li>
        <li><strong>En cours</strong> affiche les sessions lancées dans CloudCC et celles qui tournent dans un terminal ou un IDE sur le même ordinateur.</li>
        <li><strong>Archives</strong> masque des sessions des vues principales. Les fichiers <code>.jsonl</code> d’origine ne sont jamais modifiés.</li>
        <li>Dans une session, vous passez de <strong>Chat</strong> (modèle, effort, mode de permissions, pièces jointes, commandes slash, approbations) à <strong>Terminal</strong> (un vrai terminal), <strong>Fichiers</strong> et <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Par défaut, CloudCC écoute sur <code>127.0.0.1:4317</code>. Choisissez un moyen d’y accéder depuis l’extérieur :</p>
      <table>
        <thead><tr><th>Option</th><th>Il vous faut</th><th>Idéal pour</th></tr></thead>
        <tbody>
          <tr><td>Réseau local</td><td>Rien</td><td>Un téléphone sur le même Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>L’app Tailscale sur chaque appareil</td><td>Un accès privé, sans domaine</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Un domaine dont le DNS est chez Cloudflare</td><td>Votre propre adresse depuis n’importe quel navigateur</td></tr>
          <tr><td>Avancé</td><td>Votre propre reverse proxy</td><td>Un VPS existant, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guidé)</h3>
      <ol>
        <li>Installez <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> ou le gestionnaire de paquets de votre Linux).</li>
        <li>Dans Réglages › Accès à distance, choisissez <strong>Domaine personnalisé</strong> et connectez-vous à Cloudflare. Sélectionnez le domaine.</li>
        <li>Saisissez l’adresse voulue, par exemple <code>claude.yourdomain.com</code>. CloudCC crée le tunnel et l’enregistrement DNS, puis le démarre.</li>
      </ol>
      <p>
        <strong>Serveurs de noms :</strong> l’offre gratuite de Cloudflare exige que le DNS de votre domaine soit chez Cloudflare.
        Votre domaine reste enregistré là où il est (Hostinger, GoDaddy…) ; vous changez seulement ses serveurs de noms. Cloudflare
        importe vos enregistrements DNS existants, mais vérifiez que ceux de votre site et de votre messagerie ont bien suivi.
      </p>
      <h3>Tailscale</h3>
      <p>
        Installez Tailscale sur l’ordinateur et sur votre téléphone, et connectez-vous avec le même compte. Dans Réglages › Accès à
        distance, choisissez <strong>Tailscale</strong> : CloudCC lance <code>tailscale serve</code> et vous donne une adresse HTTPS du
        type <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Avancé : votre propre proxy</h3>
      <p>Pointez n’importe quel reverse proxy vers le port local et collez l’adresse publique dans <strong>URL publique</strong>. Avec Caddy :</p>
      <CaddyBlock />
      <p>Vérifiez que le proxy transmet les WebSockets (c’est le cas de Caddy et des versions récentes de nginx).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC s’installe uniquement pour votre utilisateur : il ne demande jamais de mot de passe administrateur.</p>
      <table>
        <thead><tr><th>Système</th><th>Démarrage</th><th>Empêche la veille avec</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent dans <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tâche <code>CloudCC</code> du Planificateur de tâches à l’ouverture de session</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unité utilisateur systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Commande</th><th>Rôle</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Démarre le serveur (commande par défaut).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Affiche un nouveau lien de configuration à usage unique.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Gère le service en arrière-plan.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Définit un nouveau mot de passe depuis le terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Affiche la version.</td></tr>
        </tbody>
      </table>
      <p>Les données sont stockées dans <code>~/.cloudcc</code> (configuration, index des sessions, journaux).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Toute personne connectée peut exécuter des commandes sur votre ordinateur. Traitez votre mot de passe comme une clé SSH.</li>
        <li>Localhost uniquement par défaut. Le réseau local et les tunnels s’activent explicitement.</li>
        <li>Les mots de passe sont hachés avec Argon2 ; la connexion est bloquée 15 minutes après 5 échecs.</li>
        <li>Double authentification TOTP facultative et sessions par appareil que vous pouvez déconnecter à distance.</li>
        <li>Le gestionnaire de fichiers n’ouvre que les dossiers de projets connus.</li>
        <li>Les modes de permissions de Claude Code et les règles de votre <code>settings.json</code> restent appliqués ; les approbations s’affichent dans le navigateur.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>« Claude Code n’est pas connecté »</h3>
      <p>Lancez <code>claude</code> dans un terminal sur le même ordinateur et connectez-vous, puis rechargez CloudCC.</p>
      <h3>Le port 4317 est déjà utilisé</h3>
      <p>Démarrez sur un autre port : <code>cloudcc start --port 4400</code>.</p>
      <h3>Le téléphone n’arrive pas à joindre l’adresse locale</h3>
      <p>Activez Réseau local dans les Réglages, vérifiez que les deux appareils sont sur le même Wi-Fi et autorisez Node.js dans votre pare-feu.</p>
      <h3>Le terminal ne s’ouvre pas sur macOS</h3>
      <p>Réinstallez avec <code>npm i -g cloudcc</code> ; CloudCC répare les permissions de l’assistant de terminal au démarrage.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Est-ce un produit officiel d’Anthropic ?</h3>
      <p>Non. CloudCC est un projet communautaire, non affilié à Anthropic.</p>
      <h3>Mon code quitte-t-il mon ordinateur ?</h3>
      <p>Seulement ce que Claude Code envoie déjà à Anthropic. CloudCC tourne en local ; avec un tunnel, le trafic passe par votre propre compte Cloudflare ou Tailscale.</p>
      <h3>Est-ce que ça marche avec plusieurs comptes Claude ?</h3>
      <p>Oui. Chaque dossier <code>~/.claude*</code> est un profil, et les nouvelles sessions utilisent le profil choisi.</p>
      <h3>Où signaler un bug ?</h3>
      <p>
        Ouvrez une issue sur <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
