import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Instalação',
  desktop: 'App para computador',
  'first-run': 'Primeira execução',
  onboarding: 'Configuração inicial',
  using: 'Usar o CloudCC',
  remote: 'Acesso remoto',
  service: 'Serviço em segundo plano',
  cli: 'Referência da CLI',
  security: 'Modelo de segurança',
  troubleshooting: 'Resolução de problemas',
  faq: 'Perguntas frequentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentação',
    description: 'Instala o CloudCC, configura-o, acede-lhe de qualquer lado e corre-o como serviço em segundo plano no macOS, Windows e Linux.',
  },
  eyebrow: 'Documentação',
  title: 'Documentação do CloudCC',
  onThisPage: 'Nesta página',
  backHome: 'Voltar ao início',
  toc,
  body: (
    <>
      <p className="text-lg">
        O CloudCC é um pequeno servidor que corre no teu computador e te dá uma interface web completa para o Claude Code:
        projetos, chats, sessões ao vivo, um terminal a sério, ficheiros e Git. Abres tudo a partir do telemóvel, do portátil
        ou do teu próprio domínio.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Precisas de ter o <strong>Claude Code instalado e com sessão iniciada</strong> no mesmo computador (corre{' '}
        <code>claude</code> uma vez num terminal). Escolhe uma destas opções:
      </p>
      <h3>npx (recomendado)</h3>
      <NpxBlock />
      <p>Precisa do Node.js 22 ou mais recente. Corre a versão mais recente sem instalar nada globalmente.</p>
      <h3>Script para macOS / Linux</h3>
      <CurlBlock />
      <p>Verifica se tens o Node.js 22+, instala o pacote <code>cloudcc</code> globalmente com o npm e depois inicia-o.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Instala o Node.js com o winget se não o tiveres e depois o CloudCC. O CloudCC em si não precisa de permissões de administrador.</p>
      <h3>Instalação global</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        O CloudCC também existe como app para macOS, Windows e Linux: uma janela nativa e um ícone na barra por cima do
        serviço em segundo plano. Transfere-a na <a href="/pt-PT/download/">página de transferências</a>.
      </p>
      <ul>
        <li><strong>Ainda sem CloudCC:</strong> a app instala o serviço em segundo plano com a sua própria cópia do CloudCC e depois abre a configuração na sua janela. Não precisas do Node.js.</li>
        <li><strong>CloudCC já instalado com o npm:</strong> a app encontra o serviço a correr e liga-se a ele.</li>
        <li><strong>Fechar a janela</strong> mantém o CloudCC na barra (a barra de menus no macOS), por isso o telemóvel continua a chegar ao computador.</li>
      </ul>
      <h3>Primeira abertura</h3>
      <p>A app ainda não está assinada, por isso o sistema pergunta uma vez antes de a abrir:</p>
      <ul>
        <li><strong>macOS:</strong> clica com o botão direito no CloudCC em Aplicações › Abrir e depois Abrir outra vez. Ou abre-o uma vez e vai a Definições do Sistema › Privacidade e segurança › Abrir mesmo assim.</li>
        <li><strong>Windows:</strong> se o SmartScreen disser &quot;O Windows protegeu o seu PC&quot;, clica em Mais informações › Executar mesmo assim.</li>
        <li><strong>Linux:</strong> torna o AppImage executável (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) e corre-o, ou instala o deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Quando o servidor estiver pronto, o CloudCC <strong>abre sozinho o browser</strong> em{' '}
        <code>http://localhost:4317/setup?token=…</code>. O token aparece no terminal e só funciona uma vez: mais ninguém na
        tua rede consegue fazer a configuração antes de ti.
      </p>
      <p>
        Numa máquina sem ecrã (por exemplo, por SSH) o browser não abre, por isso o link de configuração só é mostrado no
        terminal. Abre-o noutro dispositivo através de um túnel SSH: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Conta</strong>: nome de utilizador e palavra-passe (12 ou mais caracteres, que não seja comum nem tenha sido divulgada e que seja diferente do nome de utilizador). É guardada como hash Argon2.</li>
        <li><strong>Dois fatores</strong> (opcional): uma app de autenticação com códigos de 6 dígitos. Podes saltar este passo e ativá-lo mais tarde nas Definições.</li>
        <li><strong>Perfis do Claude</strong>: cada pasta <code>~/.claude*</code> com sessões é uma conta. Escolhe quais mostrar e dá-lhes nomes. Se só tiveres um perfil, o seletor de perfis fica escondido.</li>
        <li><strong>Conta Git</strong>: o CloudCC lê a tua identidade Git local e a sessão das CLIs do GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Sempre ligado</strong>: arrancar com o computador, mantê-lo acordado enquanto o Claude trabalha e escolher o acesso remoto. O sistema operativo é detetado na própria máquina, por isso é instalado o serviço certo.</li>
        <li><strong>Concluído</strong>: lê o código QR para abrir o CloudCC no telemóvel.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>Projetos</strong> são pastas com ar de código (uma pasta <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Têm chats, ficheiros e controlo de versões.</li>
        <li><strong>Chats</strong> são sessões iniciadas noutro sítio qualquer (pasta pessoal, Transferências, pastas temporárias).</li>
        <li><strong>A correr</strong> mostra as sessões iniciadas no CloudCC e as que estão a correr num terminal ou IDE no mesmo computador.</li>
        <li><strong>Arquivo</strong> esconde sessões das vistas principais. Os ficheiros <code>.jsonl</code> originais nunca são alterados.</li>
        <li>Dentro de uma sessão alternas entre <strong>Chat</strong> (modelo, esforço, modo de permissões, anexos, comandos slash, aprovações), <strong>Terminal</strong> (um terminal real), <strong>Ficheiros</strong> e <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Por omissão, o CloudCC escuta em <code>127.0.0.1:4317</code>. Escolhe uma forma de lhe aceder de fora:</p>
      <table>
        <thead><tr><th>Opção</th><th>Precisas de</th><th>Ideal para</th></tr></thead>
        <tbody>
          <tr><td>Rede local</td><td>Nada</td><td>Telemóvel no mesmo Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>A app do Tailscale em cada dispositivo</td><td>Acesso privado, sem domínio</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Um domínio com DNS na Cloudflare</td><td>O teu próprio endereço em qualquer browser</td></tr>
          <tr><td>Avançado</td><td>O teu próprio reverse proxy</td><td>VPS que já tenhas, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>Instala o <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> ou o gestor de pacotes da tua distribuição Linux).</li>
        <li>Em Definições › Acesso remoto, escolhe <strong>Domínio próprio</strong> e inicia sessão na Cloudflare. Escolhe o domínio.</li>
        <li>Escreve o endereço que queres, por exemplo <code>claude.yourdomain.com</code>. O CloudCC cria o túnel e o registo DNS e põe-no a funcionar.</li>
      </ol>
      <p>
        <strong>Nameservers:</strong> o plano gratuito da Cloudflare exige que o DNS do teu domínio esteja na Cloudflare. O
        domínio continua registado onde está (Hostinger, GoDaddy…); só mudas os nameservers. A Cloudflare importa os registos
        DNS que já tens, mas confirma que os registos do site e do email passaram.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instala o Tailscale no computador e no telemóvel e inicia sessão com a mesma conta. Em Definições › Acesso remoto
        escolhe <strong>Tailscale</strong>: o CloudCC corre <code>tailscale serve</code> e dá-te um endereço HTTPS como{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Avançado: usa o teu próprio proxy</h3>
      <p>Aponta qualquer reverse proxy para a porta local e cola o endereço público em <strong>URL pública</strong>. Com o Caddy:</p>
      <CaddyBlock />
      <p>Garante que o proxy encaminha WebSockets (o Caddy e as versões recentes do nginx fazem-no).</p>

      <h2 id="service">{toc.service}</h2>
      <p>O CloudCC instala-se só para o teu utilizador, por isso nunca te pede a palavra-passe de administrador.</p>
      <table>
        <thead><tr><th>Sistema</th><th>Como arranca</th><th>Mantém acordado com</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent em <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarefa <code>CloudCC</code> do Agendador de Tarefas, ao iniciar sessão</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidade de utilizador systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>O que faz</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Inicia o servidor (comando por omissão).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mostra um novo link de configuração de utilização única.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Gere o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define uma nova palavra-passe a partir do terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Mostra a versão.</td></tr>
        </tbody>
      </table>
      <p>Os dados ficam em <code>~/.cloudcc</code> (configuração, índice de sessões, registos).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Quem tiver sessão iniciada pode correr comandos no teu computador. Trata a tua palavra-passe como uma chave SSH.</li>
        <li>Por omissão, só localhost. A rede local e os túneis são ativados explicitamente.</li>
        <li>As palavras-passe são guardadas com hash Argon2; o início de sessão bloqueia durante 15 minutos após 5 tentativas falhadas.</li>
        <li>Dois fatores TOTP opcionais e sessões por dispositivo que podes terminar à distância.</li>
        <li>O gestor de ficheiros só abre pastas de projetos conhecidos.</li>
        <li>Os modos de permissões do Claude Code e as regras do teu <code>settings.json</code> continuam a aplicar-se; as aprovações aparecem no browser.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>«O Claude Code não tem sessão iniciada»</h3>
      <p>Corre <code>claude</code> num terminal no mesmo computador, inicia sessão e depois recarrega o CloudCC.</p>
      <h3>A porta 4317 está ocupada</h3>
      <p>Inicia noutra porta: <code>cloudcc start --port 4400</code>.</p>
      <h3>O telemóvel não chega ao endereço da rede local</h3>
      <p>Ativa a Rede local nas Definições, confirma que os dois dispositivos estão no mesmo Wi-Fi e permite o Node.js na firewall.</p>
      <h3>O terminal não abre no macOS</h3>
      <p>Reinstala com <code>npm i -g cloudcc</code>; o CloudCC corrige as permissões do helper do terminal ao arrancar.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Isto é um produto oficial da Anthropic?</h3>
      <p>Não. O CloudCC é um projeto da comunidade e não tem afiliação à Anthropic.</p>
      <h3>O meu código sai do meu computador?</h3>
      <p>Só o que o Claude Code já envia para a Anthropic. O CloudCC corre localmente; com um túnel, o tráfego passa pela tua própria conta da Cloudflare ou do Tailscale.</p>
      <h3>Funciona com várias contas do Claude?</h3>
      <p>Sim. Cada pasta <code>~/.claude*</code> é um perfil, e as novas sessões correm com o perfil que escolheres.</p>
      <h3>Onde reporto bugs?</h3>
      <p>
        Abre uma issue no <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
