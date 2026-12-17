import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Instalação',
  desktop: 'App para computador',
  'first-run': 'Primeira execução',
  onboarding: 'Configuração inicial',
  using: 'Usando o CloudCC',
  remote: 'Acesso remoto',
  service: 'Serviço em segundo plano',
  cli: 'Referência da CLI',
  security: 'Modelo de segurança',
  troubleshooting: 'Solução de problemas',
  faq: 'Perguntas frequentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentação',
    description: 'Instale o CloudCC, configure, acesse de qualquer lugar e rode como serviço em segundo plano no macOS, Windows e Linux.',
  },
  eyebrow: 'Documentação',
  title: 'Documentação do CloudCC',
  onThisPage: 'Nesta página',
  backHome: 'Voltar para o início',
  toc,
  body: (
    <>
      <p className="text-lg">
        O CloudCC é um pequeno servidor que roda no seu computador e oferece uma interface web completa para o Claude Code:
        projetos, chats, sessões ao vivo, um terminal de verdade, arquivos e Git. Você abre tudo pelo celular, pelo notebook ou
        pelo seu próprio domínio.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Você precisa do <strong>Claude Code instalado e logado</strong> no mesmo computador (rode <code>claude</code> uma vez
        em um terminal). Escolha uma destas opções:
      </p>
      <h3>npx (recomendado)</h3>
      <NpxBlock />
      <p>Requer Node.js 22 ou mais recente. Roda a versão mais nova sem instalar nada globalmente.</p>
      <h3>Script para macOS / Linux</h3>
      <CurlBlock />
      <p>Verifica se você tem o Node.js 22+, instala o pacote <code>cloudcc</code> globalmente com o npm e depois inicia.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Instala o Node.js com o winget se ele estiver faltando e depois o CloudCC. O CloudCC em si não precisa de permissão de administrador.</p>
      <h3>Instalação global</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        O CloudCC também vem como app para macOS, Windows e Linux: uma janela nativa e um ícone na bandeja por cima do
        serviço em segundo plano. Baixe na <a href="/pt-BR/download/">página de downloads</a>.
      </p>
      <ul>
        <li><strong>Ainda sem CloudCC:</strong> o app instala o serviço em segundo plano com a própria cópia do CloudCC e depois abre a configuração na janela dele. Não precisa de Node.js.</li>
        <li><strong>CloudCC já instalado com npm:</strong> o app encontra o serviço rodando e se conecta a ele.</li>
        <li><strong>Fechar a janela</strong> mantém o CloudCC na bandeja (a barra de menus no macOS), então o celular continua acessando o computador.</li>
      </ul>
      <h3>Primeira abertura</h3>
      <p>O app ainda não é assinado, então o sistema pergunta uma vez antes de abri-lo:</p>
      <ul>
        <li><strong>macOS:</strong> clique com o botão direito no CloudCC em Aplicativos › Abrir e depois Abrir de novo. Ou abra uma vez e vá em Ajustes do Sistema › Privacidade e Segurança › Abrir Mesmo Assim.</li>
        <li><strong>Windows:</strong> se o SmartScreen disser &quot;O Windows protegeu o computador&quot;, clique em Mais informações › Executar assim mesmo.</li>
        <li><strong>Linux:</strong> torne o AppImage executável (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) e rode, ou instale o deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Quando o servidor estiver pronto, o CloudCC <strong>abre o navegador sozinho</strong> em{' '}
        <code>http://localhost:4317/setup?token=…</code>. O token aparece no terminal e só funciona uma vez: ninguém mais na
        sua rede consegue fazer a configuração antes de você.
      </p>
      <p>
        Em uma máquina sem tela (por exemplo, via SSH) o navegador não abre, então o link de configuração só aparece no
        terminal. Abra em outro dispositivo por um túnel SSH: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Conta</strong>: nome de usuário e senha (12 caracteres ou mais, que não seja comum nem vazada e que seja diferente do nome de usuário). É armazenada como hash Argon2.</li>
        <li><strong>Dois fatores</strong> (opcional): um app autenticador com códigos de 6 dígitos. Você pode pular e ativar depois em Configurações.</li>
        <li><strong>Perfis do Claude</strong>: cada pasta <code>~/.claude*</code> com sessões é uma conta. Escolha quais mostrar e dê nomes a elas. Com um único perfil, o seletor de perfis fica oculto.</li>
        <li><strong>Conta Git</strong>: o CloudCC lê sua identidade Git local e o login das CLIs do GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Sempre ligado</strong>: iniciar junto com o computador, manter a máquina acordada enquanto o Claude trabalha e escolher o acesso remoto. O sistema operacional é detectado na própria máquina, então o serviço certo é instalado.</li>
        <li><strong>Pronto</strong>: escaneie o QR code para abrir o CloudCC no celular.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>Projetos</strong> são pastas que parecem código (uma pasta <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Elas têm chats, arquivos e controle de versão.</li>
        <li><strong>Chats</strong> são sessões iniciadas em qualquer outro lugar (pasta pessoal, Downloads, pastas temporárias).</li>
        <li><strong>Em execução</strong> mostra as sessões iniciadas no CloudCC e as que estão rodando em um terminal ou IDE no mesmo computador.</li>
        <li><strong>Arquivados</strong> esconde sessões das telas principais. Os arquivos <code>.jsonl</code> originais nunca são alterados.</li>
        <li>Dentro de uma sessão você alterna entre <strong>Chat</strong> (modelo, nível de raciocínio, modo de permissão, anexos, comandos de barra, aprovações), <strong>Terminal</strong> (um terminal real), <strong>Arquivos</strong> e <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Por padrão, o CloudCC escuta em <code>127.0.0.1:4317</code>. Escolha uma forma de acessar de fora:</p>
      <table>
        <thead><tr><th>Opção</th><th>Você precisa de</th><th>Ideal para</th></tr></thead>
        <tbody>
          <tr><td>Rede local</td><td>Nada</td><td>Celular no mesmo Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>O app do Tailscale em cada dispositivo</td><td>Acesso privado, sem domínio</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Um domínio com DNS na Cloudflare</td><td>Seu próprio endereço em qualquer navegador</td></tr>
          <tr><td>Avançado</td><td>Seu próprio proxy reverso</td><td>VPS que você já tem, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>Instale o <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> ou o gerenciador de pacotes da sua distro Linux).</li>
        <li>Em Configurações › Acesso remoto, escolha <strong>Domínio próprio</strong> e faça login na Cloudflare. Escolha o domínio.</li>
        <li>Digite o endereço que você quer, por exemplo <code>claude.yourdomain.com</code>. O CloudCC cria o túnel e o registro DNS e coloca tudo para rodar.</li>
      </ol>
      <p>
        <strong>Nameservers:</strong> o plano gratuito da Cloudflare exige que o DNS do seu domínio fique na Cloudflare. O
        domínio continua registrado onde está (Hostinger, GoDaddy…); você só troca os nameservers. A Cloudflare importa os
        registros DNS que você já tem, mas confira se os registros do site e do e-mail vieram junto.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instale o Tailscale no computador e no celular e faça login com a mesma conta. Em Configurações › Acesso remoto
        escolha <strong>Tailscale</strong>: o CloudCC roda <code>tailscale serve</code> e te dá um endereço HTTPS como{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Avançado: use seu próprio proxy</h3>
      <p>Aponte qualquer proxy reverso para a porta local e cole o endereço público em <strong>URL pública</strong>. Com o Caddy:</p>
      <CaddyBlock />
      <p>Confira se o proxy encaminha WebSockets (o Caddy e as versões recentes do nginx fazem isso).</p>

      <h2 id="service">{toc.service}</h2>
      <p>O CloudCC se instala só para o seu usuário, então nunca pede senha de administrador.</p>
      <table>
        <thead><tr><th>Sistema</th><th>Como inicia</th><th>Mantém acordado com</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent em <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarefa <code>CloudCC</code> do Agendador de Tarefas, no logon</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidade de usuário do systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>O que faz</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Inicia o servidor (comando padrão).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mostra um novo link de configuração de uso único.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Gerencia o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define uma nova senha pelo terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Mostra a versão.</td></tr>
        </tbody>
      </table>
      <p>Os dados ficam em <code>~/.cloudcc</code> (configuração, índice de sessões, logs).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Qualquer pessoa logada pode rodar comandos no seu computador. Trate sua senha como uma chave SSH.</li>
        <li>Por padrão, só localhost. A rede local e os túneis precisam ser ativados explicitamente.</li>
        <li>As senhas são armazenadas com hash Argon2; o login fica bloqueado por 15 minutos depois de 5 tentativas erradas.</li>
        <li>Dois fatores TOTP opcional e sessões por dispositivo que você pode encerrar remotamente.</li>
        <li>O gerenciador de arquivos só abre pastas de projetos conhecidos.</li>
        <li>Os modos de permissão do Claude Code e as regras do seu <code>settings.json</code> continuam valendo; as aprovações aparecem no navegador.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>“O Claude Code não está logado”</h3>
      <p>Rode <code>claude</code> em um terminal no mesmo computador, faça login e depois recarregue o CloudCC.</p>
      <h3>A porta 4317 está em uso</h3>
      <p>Inicie em outra porta: <code>cloudcc start --port 4400</code>.</p>
      <h3>O celular não acessa o endereço da rede local</h3>
      <p>Ative a Rede local em Configurações, confira se os dois dispositivos estão no mesmo Wi-Fi e libere o Node.js no firewall.</p>
      <h3>O terminal não abre no macOS</h3>
      <p>Reinstale com <code>npm i -g cloudcc</code>; o CloudCC corrige as permissões do helper do terminal ao iniciar.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Este é um produto oficial da Anthropic?</h3>
      <p>Não. O CloudCC é um projeto da comunidade e não tem vínculo com a Anthropic.</p>
      <h3>Meu código sai do meu computador?</h3>
      <p>Só o que o Claude Code já envia para a Anthropic. O CloudCC roda localmente; com um túnel, o tráfego passa pela sua própria conta da Cloudflare ou do Tailscale.</p>
      <h3>Funciona com várias contas do Claude?</h3>
      <p>Sim. Cada pasta <code>~/.claude*</code> é um perfil, e as novas sessões rodam com o perfil que você escolher.</p>
      <h3>Onde eu reporto bugs?</h3>
      <p>
        Abra uma issue no <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
