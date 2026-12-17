import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · a tua própria cloud para o Claude Code',
    description:
      'Interface web open source para o Claude Code que corre no teu computador. Abre os teus projetos, chats, sessões ao vivo, terminal, ficheiros e Git a partir do telemóvel, do portátil ou do teu próprio domínio. Um só comando: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code web', 'Claude Code no telemóvel', 'Claude Code remoto', 'self-hosted', 'agente de programação com IA', 'terminal', 'cloudcc'],
  },
  nav: {
    features: 'Funcionalidades',
    how: 'Como funciona',
    remote: 'Acesso remoto',
    docs: 'Documentação',
    star: 'Estrela no GitHub',
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    main: 'Principal',
    mobile: 'Telemóvel',
    language: 'Idioma',
  },
  install: {
    label: 'Método de instalação',
    npxHint: 'Precisa do Node.js 22 ou mais recente. Abre o browser quando estiver pronto.',
    curlHint: 'Verifica se tens o Node.js e depois instala e inicia o CloudCC.',
    psHint: 'PowerShell. Não precisas de permissões de administrador.',
    copy: 'Copiar',
    copied: 'Copiado',
    copyCommand: 'Copiar comando',
  },
  hero: {
    badge: 'Open source · para o Claude Code · macOS, Windows e Linux',
    title1: 'A tua própria cloud',
    title2: 'para o Claude Code.',
    lead: 'Corre no teu computador. Abre os teus projetos, chats e sessões ao vivo a partir do telemóvel, do portátil ou do teu próprio domínio.',
    docs: 'Ler a documentação',
  },
  mock: {
    projects: 'Projetos',
    running: 'A correr',
    task: 'Cupões no checkout',
    user: 'Adiciona códigos de cupão ao checkout. Por agora, só descontos em percentagem.',
    claude: 'Vou aplicar o desconto a cada artigo e correr os testes.',
    passed: '8 passaram',
    composer: 'Pergunta ao Claude… / para comandos, @ para ficheiros',
  },
  features: {
    eyebrow: 'Funcionalidades',
    title: 'Tudo o que o Claude Code faz. Agora no browser.',
    chat: ['Chat completo', 'Modelos, esforço de raciocínio, modos Auto, Plan, Accept edits e Manual. Anexos, comandos slash, consumo de tokens.'],
    shell: ['Terminal a sério', 'A CLI do Claude num terminal real, com separadores e uma fila de teclas para o teclado do telemóvel.'],
    projects: ['Projetos e chats', 'Lê todas as tuas pastas .claude e separa automaticamente os projetos dos chats soltos.'],
    files: ['Gestor de ficheiros', 'Navega, edita, carrega e transfere ficheiros em qualquer projeto.'],
    git: ['Controlo de versões', 'Diffs, commits, branches, push e pull com a tua conta do GitHub ou do GitLab.'],
    phone: ['Feito para o telemóvel', 'Instala-se como uma app, por isso aprovar um comando a partir do sofá é só um toque.'],
  },
  how: {
    eyebrow: 'Como funciona',
    title: 'Um comando. Depois esqueces que lá está.',
    run: {
      title: '1. Executa-o',
      body: 'Encontra as tuas pastas do Claude e abre sozinho a página de configuração no browser.',
      found: '2 perfis · 34 projetos',
      listening: 'A correr em localhost:4317',
      opening: 'A abrir o browser…',
    },
    setup: {
      title: '2. Configura-o no browser',
      body: 'Um assistente rápido: conta, perfis do Claude, Git e acesso remoto.',
      account: 'Conta e palavra-passe',
      github: 'GitHub ligado',
      twoFactor: 'Dois fatores (opcional)',
    },
    always: {
      title: '3. Sempre ligado',
      body: 'Regista-se como serviço nativo em segundo plano no macOS, Windows ou Linux.',
      login: 'Arranca quando inicias sessão',
    },
  },
  remote: {
    eyebrow: 'Acesso remoto',
    title: 'Sem portas abertas. O teu próprio domínio.',
    lead: 'Escolhe como chegas ao teu computador. O CloudCC trata do túnel, do certificado e do início de sessão.',
    lan: ['Rede local', 'Mesmo Wi-Fi, lês um código QR'],
    tailscale: ['Tailscale', 'Rede privada para os teus dispositivos, sem precisares de domínio'],
    domain: ['Domínio próprio', 'Cloudflare Tunnel com o teu domínio, HTTPS automático'],
    proxy: ['Avançado: usa o teu próprio proxy', 'Caddy, nginx, um VPS… aponta-o para a porta local'],
    free: 'grátis',
    recommended: 'recomendado',
    manual: 'manual',
  },
  cta: {
    title: 'A funcionar em 30 segundos.',
    docs: 'Ler a documentação',
  },
  footer: {
    legal: '© 2026 CloudCC · Licença MIT · Projeto da comunidade, sem afiliação à Anthropic.',
    docs: 'Documentação',
    changelog: 'Alterações',
  },
};

export default dict;
