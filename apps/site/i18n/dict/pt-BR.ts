import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · sua própria nuvem para o Claude Code',
    description:
      'Interface web open source para o Claude Code que roda no seu computador. Abra seus projetos, chats, sessões ao vivo, terminal, arquivos e Git pelo celular, pelo notebook ou pelo seu próprio domínio. Um único comando: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code web', 'Claude Code no celular', 'Claude Code remoto', 'self-hosted', 'agente de programação com IA', 'terminal', 'cloudcc'],
  },
  nav: {
    features: 'Recursos',
    how: 'Como funciona',
    remote: 'Acesso remoto',
    docs: 'Documentação',
    star: 'Dê uma estrela no GitHub',
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    main: 'Principal',
    mobile: 'Celular',
    language: 'Idioma',
  },
  install: {
    label: 'Forma de instalação',
    npxHint: 'Requer Node.js 22 ou mais recente. Abre o navegador quando estiver pronto.',
    curlHint: 'Verifica se você tem o Node.js e depois instala e inicia o CloudCC.',
    psHint: 'PowerShell. Não precisa de permissão de administrador.',
    copy: 'Copiar',
    copied: 'Copiado',
    copyCommand: 'Copiar comando',
  },
  hero: {
    badge: 'Open source · para o Claude Code · macOS, Windows e Linux',
    title1: 'Sua própria nuvem',
    title2: 'para o Claude Code.',
    lead: 'Roda no seu computador. Abra seus projetos, chats e sessões ao vivo pelo celular, pelo notebook ou pelo seu próprio domínio.',
    docs: 'Ler a documentação',
  },
  mock: {
    projects: 'Projetos',
    running: 'Em execução',
    task: 'Cupons no checkout',
    user: 'Adicione códigos de cupom ao checkout. Por enquanto, só descontos em porcentagem.',
    claude: 'Vou aplicar o desconto em cada item e rodar os testes.',
    passed: '8 passaram',
    composer: 'Pergunte ao Claude… / para comandos, @ para arquivos',
  },
  features: {
    eyebrow: 'Recursos',
    title: 'Tudo o que o Claude Code faz. Agora no navegador.',
    chat: ['Chat completo', 'Modelos, nível de raciocínio, modos Auto, Plan, Accept edits e Manual. Anexos, comandos de barra, uso de tokens.'],
    shell: ['Terminal de verdade', 'A CLI do Claude em um terminal real, com abas e uma linha de teclas extras para o teclado do celular.'],
    projects: ['Projetos e chats', 'Lê todas as suas pastas .claude e separa automaticamente os projetos dos chats avulsos.'],
    files: ['Gerenciador de arquivos', 'Navegue, edite, envie e baixe arquivos em qualquer projeto.'],
    git: ['Controle de versão', 'Diffs, commits, branches, push e pull com sua conta do GitHub ou do GitLab.'],
    phone: ['Feito para o celular', 'Dá para instalar como app, então aprovar um comando do sofá leva um toque.'],
  },
  how: {
    eyebrow: 'Como funciona',
    title: 'Um comando. Depois você esquece que ele está lá.',
    run: {
      title: '1. Rode',
      body: 'Encontra suas pastas do Claude e abre sozinho a página de configuração no navegador.',
      found: '2 perfis · 34 projetos',
      listening: 'Rodando em localhost:4317',
      opening: 'Abrindo o navegador…',
    },
    setup: {
      title: '2. Configure no navegador',
      body: 'Um assistente rápido: conta, perfis do Claude, Git e acesso remoto.',
      account: 'Conta e senha',
      github: 'GitHub conectado',
      twoFactor: 'Dois fatores (opcional)',
    },
    always: {
      title: '3. Sempre ligado',
      body: 'Se registra como serviço nativo em segundo plano no macOS, Windows ou Linux.',
      login: 'Inicia quando você faz login',
    },
  },
  remote: {
    eyebrow: 'Acesso remoto',
    title: 'Sem portas abertas. Seu próprio domínio.',
    lead: 'Escolha como você acessa seu computador. O CloudCC cuida do túnel, do certificado e do login.',
    lan: ['Rede local', 'Mesmo Wi-Fi, é só escanear um QR code'],
    tailscale: ['Tailscale', 'Rede privada para seus dispositivos, sem precisar de domínio'],
    domain: ['Domínio próprio', 'Cloudflare Tunnel com seu domínio, HTTPS automático'],
    proxy: ['Avançado: use seu próprio proxy', 'Caddy, nginx, uma VPS… aponte para a porta local'],
    free: 'grátis',
    recommended: 'recomendado',
    manual: 'manual',
  },
  cta: {
    title: 'Funcionando em 30 segundos.',
    docs: 'Ler a documentação',
  },
  footer: {
    legal: '© 2026 CloudCC · Licença MIT · Projeto da comunidade, sem vínculo com a Anthropic.',
    docs: 'Documentação',
    changelog: 'Novidades',
  },
};

export default dict;
