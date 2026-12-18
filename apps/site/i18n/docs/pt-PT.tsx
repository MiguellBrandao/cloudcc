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
  start: 'Primeiros passos',
  use: 'Usar o CloudCC',
  anywhere: 'Apps e acesso',
  reference: 'Referência',
};

const toc: DocsContent['toc'] = {
  install: 'Instalação',
  'first-run': 'Primeira execução',
  'sign-in': 'Iniciar sessão',
  home: 'Projetos e conversas',
  chat: 'A conversa',
  terminal: 'Terminais',
  files: 'Ficheiros',
  git: 'Git',
  plugins: 'Plugins, skills e conectores',
  'chrome-artifacts': 'Claude in Chrome e artefactos',
  accounts: 'Contas e utilização',
  notifications: 'Notificações',
  settings: 'Definições e idiomas',
  desktop: 'App para computador',
  phone: 'No telemóvel',
  remote: 'Acesso remoto',
  service: 'Serviço em segundo plano',
  cli: 'Referência da CLI',
  config: 'Configuração e dados',
  security: 'Segurança',
  troubleshooting: 'Resolução de problemas',
  faq: 'Perguntas frequentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentação',
    description:
      'Instala o CloudCC, configura-o, usa a conversa, os terminais, os ficheiros e o Git, acede-lhe a partir do telemóvel ou do teu próprio domínio e corre-o como serviço em segundo plano no macOS, Windows e Linux.',
  },
  eyebrow: 'Documentação',
  title: 'Documentação do CloudCC',
  onThisPage: 'Nesta página',
  backHome: 'Voltar ao início',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        O CloudCC é um pequeno servidor que corre no teu próprio computador, ao lado do Claude Code. Lê todas as pastas do
        Claude Code que tens (<code>~/.claude</code>, <code>~/.claude-work</code>…), organiza as sessões em projetos e
        conversas e dá-te uma app web completa: conversa, terminais, ficheiros e Git. Abre-o no browser, na app para
        computador ou no telemóvel. O teu código e as tuas conversas ficam no teu computador: não há conta CloudCC nem nenhum
        servidor CloudCC pelo meio.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        No computador onde o CloudCC corre precisas do <a href={CLAUDE_CODE_DOCS}>Claude Code</a>{' '}
        <strong>instalado e com sessão iniciada</strong> (corre <code>claude</code> uma vez num terminal). Depois escolhe uma
        forma de instalar o CloudCC.
      </p>
      <h3>App para computador (recomendado)</h3>
      <p>
        Transfere a app para macOS, Windows ou Linux na <a href="/pt-PT/download/">página de transferências</a>. Instala tudo
        o que precisa, incluindo o próprio CloudCC, por isso não precisas do Node.js. Vê <a href="#desktop">App para computador</a>.
      </p>
      <h3>A partir do terminal com npx</h3>
      <NpxBlock />
      <p>
        Precisa do Node.js 22 ou mais recente. O CloudCC arranca, encontra as tuas pastas do Claude e abre a página de
        configuração no browser. Para o instalar globalmente:
      </p>
      <GlobalInstallBlock />
      <h3>Scripts de instalação</h3>
      <p>macOS e Linux: verifica se tens o Node.js 22+, instala o CloudCC com o npm e depois inicia-o.</p>
      <CurlBlock />
      <p>Windows (PowerShell): instala o Node.js com o winget se faltar e depois o CloudCC. O CloudCC em si não precisa de permissões de administrador.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>O primeiro arranque mostra uma <strong>ligação de configuração de uso único</strong> e abre-a no browser:</p>
      <FirstRunBlock />
      <p>
        O token na ligação garante que mais ninguém na tua rede reclama o CloudCC antes de ti. Perdeste a ligação? Corre{' '}
        <code>cloudcc setup</code>. Num computador sem ecrã (por exemplo por SSH), abre a ligação a partir de outro
        dispositivo através de um túnel SSH:
      </p>
      <SshTunnelBlock />
      <p>A configuração demora cerca de dois minutos:</p>
      <ol>
        <li>
          <strong>Conta.</strong> Um nome de utilizador e uma palavra-passe com pelo menos 6 caracteres, com uma letra, um
          número e um símbolo. Não pode ser uma palavra-passe comum nem o teu nome de utilizador. É guardada como hash
          Argon2id.
        </li>
        <li>
          <strong>Segurança</strong> (opcional). Adiciona uma chave de acesso (Face ID, Touch ID, Windows Hello ou uma chave
          de segurança) e/ou códigos de dois fatores de uma app autenticadora como 1Password, Google Authenticator ou Authy.
          Com dois fatores recebes códigos de recuperação de uso único: guarda-os num sítio seguro. Também podes fazer isto
          mais tarde nas Definições.
        </li>
        <li>
          <strong>Perfis do Claude.</strong> Cada pasta <code>.claude*</code> com sessões é uma conta Claude. Escolhe quais
          mostrar, dá-lhes nomes e escolhe o predefinido. Com um só perfil, o seletor de perfis fica escondido.
        </li>
        <li>
          <strong>Conta Git.</strong> O CloudCC mostra a identidade Git local e a sessão da CLI do GitHub ou do GitLab
          (<code>gh</code>, <code>glab</code>) que encontrou, para fazeres push, pull e abrires pull requests de qualquer lado.
        </li>
        <li>
          <strong>Sempre ligado.</strong> Inicia o CloudCC quando entras na sessão (é instalado o serviço certo para o teu
          sistema, sem palavra-passe de administrador), mantém o computador acordado enquanto o Claude trabalha e abre o acesso
          na tua rede local.
        </li>
        <li>
          <strong>App para computador</strong> (opcional, aparece em browsers de computador). Uma ligação para transferir a
          app, que se liga a este mesmo CloudCC.
        </li>
        <li>
          <strong>Concluído.</strong> Lê o código QR com o telemóvel para abrir lá o CloudCC.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Palavra-passe:</strong> entra com o teu nome de utilizador e palavra-passe.</li>
        <li>
          <strong>Dois fatores:</strong> se estiver ligado, o CloudCC pede a seguir o código de 6 dígitos da tua app
          autenticadora. Um código de recuperação também serve, uma vez cada.
        </li>
        <li>
          <strong>Chaves de acesso:</strong> escolhe <strong>Entrar com uma chave de acesso</strong>. Os browsers só permitem
          chaves de acesso em endereços <code>https://</code> e em <code>localhost</code>, e uma chave de acesso pertence ao
          endereço onde foi criada, por isso adiciona uma para cada endereço que usas (por exemplo o teu endereço Tailscale e
          o teu próprio domínio). Num endereço de rede local <code>http://</code> simples, usa a palavra-passe.
        </li>
        <li>
          <strong>Na app para computador:</strong> a janela da app não consegue usar as chaves de acesso do sistema, por isso{' '}
          <strong>Entrar com uma chave de acesso</strong> abre o teu browser predefinido, confirmas lá e o browser devolve à
          app um código de uso único (válido durante 2 minutos). O browser em si continua sem sessão iniciada. Adiciona novas
          chaves de acesso a partir de um browser.
        </li>
      </ul>
      <p>
        Cada dispositivo tem a sua própria sessão durante 30 dias. Vê os dispositivos e termina as suas sessões em{' '}
        <strong>Definições › Segurança</strong>. Esqueceste a palavra-passe? Corre <code>cloudcc reset-password</code> no
        computador.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        O <strong>Início</strong> mostra o que está a correr agora (uma sessão à tua espera fica destacada), os projetos
        recentes e as conversas recentes. <strong>Projetos</strong>, <strong>Conversas</strong> e <strong>A correr</strong>{' '}
        têm as suas próprias páginas, e <strong>Cmd/Ctrl+K</strong> pesquisa em tudo.
      </p>
      <ul>
        <li>
          Um <strong>projeto</strong> é uma pasta que parece código: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> e semelhantes. As
          sessões em worktrees do Claude Code ficam agrupadas no projeto principal. Podes afixar, mudar o nome ou reclassificar
          qualquer um.
        </li>
        <li>Uma <strong>conversa</strong> é uma sessão iniciada noutro sítio qualquer (a tua pasta pessoal, Transferências, pastas temporárias).</li>
        <li>
          <strong>A correr</strong> lista as sessões iniciadas no CloudCC, as sessões a correr num terminal ou IDE no mesmo
          computador e os terminais que estão a correr um comando.
        </li>
      </ul>
      <h3>Adicionar um projeto</h3>
      <ul>
        <li><strong>Abrir uma pasta</strong> do computador: navega até ela ou cola um caminho como <code>~/code/app</code>.</li>
        <li>
          <strong>Clonar um repositório:</strong> escolhe um dos teus repositórios do GitHub (através da CLI do GitHub,
          depois de <code>gh auth login</code>) ou cola qualquer URL git, https ou ssh.
        </li>
        <li><strong>Novo projeto:</strong> uma pasta vazia, com <code>git init</code> e um README se quiseres.</li>
      </ul>
      <p>
        Os projetos novos e os clones vão para a <strong>Pasta de projetos</strong>, que podes mudar nas Definições. Dentro
        de uma sessão, a barra no topo alterna entre <strong>Conversa</strong>, <strong>Terminal</strong>,{' '}
        <strong>Ficheiros</strong> e <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        A conversa é desenhada como a extensão do Claude Code para o VS Code. Cada turno do Claude lê-se como uma linha do
        tempo de linhas discretas de ferramentas, com diffs que podes abrir. As sessões que inicias aqui são sessões normais
        do Claude Code, por isso também aparecem na CLI e no teu IDE.
      </p>
      <h3>A caixa de mensagem</h3>
      <ul>
        <li>
          <strong>Modelo:</strong> <strong>Predefinido</strong> deixa o Claude Code escolher o modelo, ou escolhe Opus, Fable,
          Sonnet, Haiku e mais modelos. O mesmo menu tem o controlo de <strong>Esforço</strong> (de Baixo a Máximo) e o{' '}
          <strong>Ultracode</strong>, em que o Claude planeia o trabalho e corre subagentes para ele (nos modelos que o
          suportam).
        </li>
        <li>
          <strong>Modo:</strong> <strong>Manual</strong> pergunta antes de edições e comandos, <strong>Aceitar edições</strong>{' '}
          edita os ficheiros do projeto sem perguntar, <strong>Planear</strong> explora e apresenta um plano antes de mudar
          seja o que for, e <strong>Auto</strong> corre o que considera de menor risco e bloqueia o resto. Clica no modo ou
          carrega em <strong>Shift+Tab</strong> para o mudar.
        </li>
        <li>
          <strong>Menu <code>/</code>:</strong> comandos e skills, com as skills do próprio projeto primeiro, mais anexar,
          compactar a conversa, exportar para Markdown, utilização e mais.
        </li>
        <li><strong>Menções <code>@</code>:</strong> escreve <code>@</code> para mencionar um ficheiro do projeto.</li>
        <li><strong>Anexos:</strong> anexa ficheiros, ou cola e arrasta imagens.</li>
        <li>
          <strong>Ditado por voz:</strong> toca no microfone para ditar. Escolhe nas Definições o ditado do próprio Claude Code
          ou o do browser. Os browsers só permitem o microfone em <code>https://</code> ou no computador onde o CloudCC corre.
        </li>
        <li>Enquanto o Claude trabalha podes continuar a escrever: a mensagem fica em fila. A utilização de contexto da sessão aparece ao lado da caixa.</li>
      </ul>
      <h3>Perguntas e aprovações</h3>
      <p>
        Quando o Claude faz uma pergunta, ela fica acima da caixa de mensagem: escolhe uma ou mais respostas, escreve a tua ou
        acrescenta uma nota. As aprovações de ferramentas oferecem <strong>Permitir</strong>, <strong>Permitir sempre</strong>{' '}
        ou <strong>Recusar</strong>. As regras de permissões do <code>settings.json</code> do teu Claude Code continuam a
        aplicar-se.
      </p>
      <h3>Mapa de agentes e painéis</h3>
      <p>
        O <strong>mapa de agentes</strong> mostra cada subagente ao vivo: o que está a fazer, quanto tempo demorou e os tokens
        que usou, mais a lista de tarefas do Claude. Outros painéis mostram a utilização do plano, o estado da sessão e o{' '}
        <code>CLAUDE.md</code> do projeto.
      </p>
      <h3>Avisos</h3>
      <p>
        Os avisos na conversa explicam limites (um limite de 5 horas ou semanal perto de ser atingido ou atingido, e quando é
        reposto), erros (Claude Code sem sessão iniciada, sobrecarga, faturação) e porque é que um turno parou. Se uma sessão
        estiver aberta noutra app no computador, podes acompanhá-la aqui; enviar uma mensagem continua-a a partir do CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Cada projeto tem os seus próprios terminais: shells reais (PTY) que vivem no servidor. Vês os mesmos separadores em
        todos os dispositivos, e continuam a correr depois de fechares a página. Abre um terminal novo, um terminal numa
        pasta ou a CLI do Claude Code.
      </p>
      <p>
        <strong>Abrir esta conversa na CLI</strong> continua a conversa atual num separador de terminal. Enquanto o Claude
        corre lá, a conversa web fica só de leitura e mostra uma barra <strong>Ir para o Terminal</strong>; volta a ser
        editável quando sais do Claude no terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Explora os ficheiros do projeto e edita-os com realce de sintaxe (<strong>Cmd/Ctrl+S</strong> guarda). Carrega,
        transfere, muda o nome e elimina. O gestor de ficheiros só abre caminhos dentro do projeto, incluindo links
        simbólicos.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Vê as alterações e os diffs, prepara ficheiros para commit e faz commit com uma mensagem escrita por ti ou pelo
        Claude. Muda e cria branches, faz pull e push, lê o histórico e abre um pull request. O CloudCC usa a identidade Git e
        a sessão do <code>gh</code> ou do <code>glab</code> que já existem no computador.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        A página <strong>Plugins</strong> gere o que cada perfil do Claude pode usar: plugins instalados, marketplaces e o
        respetivo catálogo, skills e conectores MCP com o seu estado. Ativa as coisas em todo o lado ou só num projeto.
        Adiciona conectores personalizados, edita skills ou carrega uma skill num zip. Instalar um plugin ou adicionar um
        conector que corre código no teu computador pede sempre confirmação primeiro.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        As conversas podem usar o <strong>Claude in Chrome</strong> para trabalhar no teu browser e publicar{' '}
        <strong>artefactos do Claude</strong> (páginas, apresentações e quadros brancos na tua conta claude.ai), tal como na
        CLI e na extensão do VS Code. Liga ou desliga cada um por perfil em <strong>Definições › Perfis do Claude</strong>. O
        Claude in Chrome segue a definição do próprio Claude Code, a não ser que a definas aqui.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Cada pasta <code>~/.claude*</code> é um perfil, e cada sessão nova corre com o perfil que escolheres.{' '}
        <strong>Conta e utilização</strong> mostra os limites de cada plano (5 horas e semanal), os mesmos números que{' '}
        <code>/usage</code> no Claude Code. Para adicionar uma segunda conta, inicia sessão no Claude Code uma vez com outra
        pasta de configuração:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        O CloudCC avisa-te quando o Claude precisa de aprovação, faz uma pergunta, termina ou para com um erro e, se
        quiseres, quando um subagente termina, um comando longo no terminal acaba ou a utilização está perto de um limite.
        Escolhe os eventos em <strong>Definições › Notificações</strong> e envia um teste a partir daí.
      </p>
      <ul>
        <li><strong>Na app:</strong> avisos, uma contagem de não lidas no título do separador e um ponto no favicon.</li>
        <li><strong>No browser:</strong> notificações do sistema enquanto a página está escondida.</li>
        <li>
          <strong>Web Push:</strong> enviadas do teu computador para o telemóvel, mesmo com o CloudCC fechado lá. Precisa de
          HTTPS e, no iPhone e no iPad, funciona na app adicionada ao ecrã principal.
        </li>
        <li><strong>App para computador:</strong> notificações nativas, também com a janela escondida.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Acesso remoto:</strong> rede local, Tailscale, domínio personalizado ou o teu próprio proxy.</li>
        <li><strong>Segurança:</strong> palavra-passe, chaves de acesso, dois fatores e dispositivos com sessão iniciada.</li>
        <li><strong>Notificações:</strong> eventos e dispositivos.</li>
        <li><strong>Perfis do Claude:</strong> nomes, perfil predefinido, Claude in Chrome e artefactos.</li>
        <li><strong>Contas Git</strong> e a <strong>Pasta de projetos</strong>.</li>
        <li><strong>Sempre ligado:</strong> iniciar ao entrar na sessão e manter o computador acordado.</li>
        <li><strong>Aspeto:</strong> tema Grafite, Ardósia, Zinco ou Claro, cor de destaque, tamanho da interface e largura da conversa.</li>
        <li><strong>Idioma</strong> e <strong>Ditado</strong>.</li>
      </ul>
      <p>
        O CloudCC fala 11 idiomas na app, neste site e na CLI: inglês, português (Portugal e Brasil), espanhol, francês,
        alemão, italiano, japonês, coreano, chinês tradicional e indonésio.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        A app para computador para macOS, Windows e Linux é uma janela nativa e um ícone na área de notificação (barra de
        menus) por cima do serviço em segundo plano. Nunca corre um segundo servidor. Transfere-a na{' '}
        <a href="/pt-PT/download/">página de transferências</a>.
      </p>
      <h3>Este computador ou outro</h3>
      <p>
        O primeiro arranque pergunta onde corre o CloudCC e memoriza a resposta. Muda-a mais tarde com{' '}
        <strong>Mudar de ligação…</strong> no menu da app ou na área de notificação.
      </p>
      <ul>
        <li>
          <strong>Usar este computador.</strong> Sem CloudCC ainda, a app instala o serviço em segundo plano com a cópia do
          CloudCC que traz consigo e abre a configuração na sua janela. Se o CloudCC já estiver instalado com o npm, a app
          encontra o serviço em execução e liga-se a ele, e pergunta antes de o mudar para uma cópia mais recente da app.
        </li>
        <li>
          <strong>Ligar a outro computador.</strong> Introduz o endereço de um CloudCC que corre noutro sítio (um endereço
          Tailscale, o teu próprio domínio ou um endereço de rede local como <code>http://192.168.1.64:4317</code>). A app
          verifica se o CloudCC responde lá, avisa antes de usar <code>http://</code> simples pela internet, e inicias sessão
          como num browser. Nada é instalado neste computador. Os endereços recentes ficam guardados para os reutilizares com
          um clique.
        </li>
      </ul>
      <h3>Área de notificação e janela</h3>
      <p>
        <strong>Fechar a janela</strong> mantém a app na área de notificação e o serviço a correr, para que o telemóvel
        continue a chegar ao computador. A área de notificação mostra as conversas a correr e as aprovações pendentes, e
        permite pausar ou retomar o serviço, abrir ao iniciar sessão, procurar atualizações, sair da app, ou parar o serviço
        e sair. As notificações são nativas, e clicar numa traz a janela de volta.
      </p>
      <h3>Atualizações</h3>
      <p>
        A app verifica as GitHub Releases. O Windows e o AppImage de Linux atualizam no próprio sítio. No macOS a app avisa-te
        quando sai uma versão nova e abre a página de transferências. O serviço continua a funcionar depois de uma
        atualização.
      </p>
      <h3>Primeiro arranque</h3>
      <p>As versões ainda não estão assinadas, por isso o sistema pergunta uma vez antes de abrir a app:</p>
      <ul>
        <li>
          <strong>macOS:</strong> clica com o botão direito no CloudCC em Aplicações › Abrir, e depois Abrir outra vez. Ou
          tenta abri-la e vai a Definições do Sistema › Privacidade e segurança › Abrir mesmo assim. Ou corre:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> se o SmartScreen disser &quot;O Windows protegeu o PC&quot;, clica em Mais informações › Executar mesmo assim.</li>
        <li><strong>Linux:</strong> torna o AppImage executável e corre-o, ou instala o deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Não há app nas lojas: o CloudCC é uma Progressive Web App. Abre o teu endereço do CloudCC no telemóvel e adiciona-o
        ao ecrã principal para teres um ícone e uma app em ecrã inteiro.
      </p>
      <ul>
        <li><strong>iPhone e iPad:</strong> no Safari, toca em Partilhar e depois em Adicionar ao ecrã principal.</li>
        <li><strong>Android:</strong> no Chrome, abre o menu e toca em Instalar app.</li>
      </ul>
      <p>
        Em <code>http://</code> simples (por exemplo um endereço de rede local), o iPhone e o iPad instalam na mesma a app,
        mas as notificações, as chaves de acesso e o microfone precisam de HTTPS, e o Chrome no Android só adiciona um atalho
        do browser. Usa o <a href="#remote">Tailscale ou um domínio personalizado</a> para teres HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        O CloudCC escuta sempre em <code>127.0.0.1</code>. Escolhe de que outra forma lhe acedes em{' '}
        <strong>Definições › Acesso remoto</strong>:
      </p>
      <table>
        <thead><tr><th>Opção</th><th>Precisas de</th><th>Ideal para</th></tr></thead>
        <tbody>
          <tr><td>Rede local</td><td>Nada</td><td>Um telemóvel na mesma rede Wi-Fi (código QR)</td></tr>
          <tr><td>Tailscale</td><td>A app Tailscale em cada dispositivo</td><td>Acesso HTTPS privado, sem domínio</td></tr>
          <tr><td>Domínio personalizado (Cloudflare Tunnel)</td><td>Um domínio com DNS na Cloudflare</td><td>O teu próprio endereço em qualquer browser, sem portas abertas</td></tr>
          <tr><td>Avançado</td><td>O teu próprio reverse proxy</td><td>Um VPS existente, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Rede local</h3>
      <p>
        Liga a <strong>Rede local</strong> e o CloudCC passa a escutar também no teu endereço de rede local (por exemplo{' '}
        <code>http://192.168.1.42:4317</code>). Lê o código QR com o telemóvel. O localhost continua a funcionar enquanto a
        ligas ou desligas.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instala o <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> no computador e no telemóvel, inicia sessão em ambos com a mesma
        conta e escolhe <strong>Tailscale</strong>. O CloudCC corre <code>tailscale serve</code> e dá-te um endereço HTTPS
        como <code>https://my-pc.tail1234.ts.net</code> a que só os teus dispositivos conseguem aceder.
      </p>
      <h3>Domínio personalizado com Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>
          Instala o <code>cloudflared</code> (no Linux, usa os <a href={CLOUDFLARED_LINUX}>pacotes para Linux</a>):
          <CloudflaredBlock />
        </li>
        <li>
          O DNS do teu domínio tem de estar na Cloudflare (o plano gratuito chega). O domínio continua registado onde está; só
          mudas os nameservers. Confirma que os registos do teu site e do email passaram.
        </li>
        <li>
          No CloudCC, escolhe <strong>Domínio personalizado</strong>, inicia sessão na Cloudflare, escolhe o domínio e escreve
          um hostname como <code>claude.example.com</code>.
        </li>
      </ol>
      <p>O CloudCC cria o túnel e o registo DNS e mantém o túnel a correr, também depois de um reinício. Não é aberta nenhuma porta no teu router.</p>
      <h3>Avançado: usa o teu próprio proxy</h3>
      <p>Aponta qualquer reverse proxy para a porta local e introduz o endereço dele como <strong>URL público</strong>. Com o Caddy:</p>
      <CaddyBlock />
      <p>Confirma que o proxy encaminha WebSockets: as conversas e os terminais precisam deles (o Caddy e as versões recentes do nginx fazem-no).</p>
      <p>
        <strong>Nota:</strong> expor o CloudCC à internet torna pública a sua página de início de sessão. Usa uma
        palavra-passe forte e adiciona uma chave de acesso ou dois fatores.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        O CloudCC pode arrancar quando entras na sessão e reiniciar se parar. A configuração inicial oferece-o, ou corre{' '}
        <code>cloudcc service install</code>. Instala-se <strong>só para o teu utilizador</strong>, por isso nunca pede a
        palavra-passe de administrador.
      </p>
      <table>
        <thead><tr><th>Sistema</th><th>Como arranca</th><th>Mantém acordado com</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarefa do Agendador de Tarefas <code>CloudCC</code> ao iniciar sessão (janela escondida)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidade de utilizador systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Se iniciaste o CloudCC com <code>npx</code>, instalar o serviço instala primeiro o CloudCC globalmente, para que o
        serviço não dependa da cache temporária do npm. Manter o computador acordado pode ser desligado nas Definições.
      </p>
      <h3>Depois de um reinício</h3>
      <p>
        Reiniciar o CloudCC (ou o computador) fecha as conversas e os terminais que correm dentro dele. As conversas que
        estavam a meio de um turno mostram porque é que o Claude parou e um botão <strong>Continuar</strong>, e uma mensagem
        enviada para uma conversa fechada pelo reinício retoma a sessão em vez de falhar.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>O que faz</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Inicia o CloudCC (o mesmo que <code>cloudcc start</code>). Se já estiver a correr na porta, só o abre.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Inicia numa porta (predefinida 4317) e endereço (predefinido <code>127.0.0.1</code>, ou <code>0.0.0.0</code> com o acesso na rede local ligado), sem abrir o browser se quiseres.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mostra (e abre) a ligação de configuração de uso único.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Mostra se o CloudCC está a correr.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Instala o serviço em segundo plano e inicia-o.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Remove o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Mostra o estado do serviço.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Inicia o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Para-o (volta a arrancar no próximo início de sessão).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define uma nova palavra-passe. Também desliga os dois fatores e termina a sessão em todos os dispositivos.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Ajuda para um comando.</td></tr>
        </tbody>
      </table>
      <h3>Opções globais</h3>
      <table>
        <thead><tr><th>Opção</th><th>O que faz</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Idioma das mensagens: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Mostra a versão.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Mostra a ajuda.</td></tr>
        </tbody>
      </table>
      <p>
        Sem <code>--lang</code>, a CLI usa <code>CLOUDCC_LANG</code>, depois <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> e o idioma do sistema.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>O CloudCC guarda os seus próprios dados em <code>~/.cloudcc</code> (ou <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Caminho</th><th>O quê</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Conta (hash Argon2), chaves de acesso, sessões dos dispositivos, perfis, projetos guardados e definições de acesso remoto. Só tu o podes ler.</td></tr>
          <tr><td><code>meta.json</code></td><td>Afixados, sessões com nome alterado e substituições de projetos.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Definições de notificações, subscrições Web Push e chaves VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Conversas que um reinício interrompeu a meio de um turno.</td></tr>
          <tr><td><code>icons/</code></td><td>Ícones de plugins e conectores em cache.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token que a app para computador usa para ler o estado da área de notificação.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Saída do serviço em segundo plano.</td></tr>
        </tbody>
      </table>
      <p>
        O CloudCC <strong>lê</strong> os ficheiros de sessão do Claude Code e nunca os edita; os afixados e os nomes ficam em{' '}
        <code>meta.json</code>.
      </p>
      <h3>Variáveis de ambiente</h3>
      <table>
        <thead><tr><th>Variável</th><th>Predefinição</th><th>Significado</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Onde o CloudCC guarda os seus dados.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>A tua pasta pessoal</td><td>Pasta onde se procuram perfis <code>.claude*</code>.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Idioma do sistema</td><td>Idioma da CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Incluído no Agent SDK</td><td>Caminho para o binário do Claude Code usado nos comandos de plugins.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Não definida</td><td>Recusa instalar, iniciar ou parar o serviço em segundo plano nesta execução.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Não definida</td><td>Mostra os erros do servidor, os erros das notificações e o stderr do Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>O CloudCC dá a quem inicia sessão um terminal no teu computador. Foi feito a pensar nisso:</p>
      <ul>
        <li><strong>Só localhost por predefinição.</strong> A rede local e o acesso remoto têm de ser ativados por ti.</li>
        <li><strong>Ligação de configuração de uso único:</strong> só quem consegue ver o teu terminal pode criar a conta.</li>
        <li><strong>Palavras-passe:</strong> pelo menos 6 caracteres com uma letra, um número e um símbolo, verificadas contra palavras-passe comuns e o teu nome de utilizador, com hash Argon2id.</li>
        <li><strong>Chaves de acesso</strong> (WebAuthn) e <strong>dois fatores</strong> com qualquer app TOTP, mais códigos de recuperação de uso único.</li>
        <li><strong>Bloqueio:</strong> 5 tentativas falhadas de início de sessão (palavra-passe ou chave de acesso) bloqueiam o início de sessão durante 15 minutos.</li>
        <li><strong>Sessões por dispositivo:</strong> cookies HttpOnly e SameSite de 30 dias, listadas nas Definições e revogáveis uma a uma. Mudar a palavra-passe termina a sessão em todos os outros dispositivos.</li>
        <li><strong>Proteção entre sites:</strong> os pedidos que mudam estado e os WebSockets têm de vir da própria página do CloudCC.</li>
        <li><strong>Os ficheiros ficam dentro dos projetos:</strong> o gestor de ficheiros recusa caminhos fora do projeto, incluindo links simbólicos.</li>
        <li><strong>O código só corre quando dizes:</strong> instalar plugins ou adicionar servidores MCP stdio pede confirmação primeiro.</li>
        <li><strong>As permissões do Claude continuam a aplicar-se:</strong> os modos e as regras do teu <code>settings.json</code> funcionam como na CLI; as aprovações simplesmente aparecem no browser.</li>
      </ul>
      <p>Encontraste uma vulnerabilidade? Vê o <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>O browser não abriu</h3>
      <p>Copia a ligação mostrada no terminal. Perdeste-a? Corre <code>cloudcc setup</code>.</p>
      <h3>A porta 4317 já está em uso</h3>
      <p>
        Corre <code>cloudcc start --port 4318</code>. Se o próprio CloudCC já estiver a correr (por exemplo como serviço),{' '}
        <code>cloudcc</code> só o abre. <code>cloudcc service status</code> mostra o que está instalado e a correr.
      </p>
      <h3>Esqueci-me da palavra-passe ou perdi o telemóvel</h3>
      <p>No computador, corre <code>cloudcc reset-password</code>. Também desliga os dois fatores e termina a sessão em todos os dispositivos.</p>
      <h3>&quot;Sem sessão iniciada no Claude&quot; ou erros de autenticação numa conversa</h3>
      <p>
        O CloudCC usa a sessão do Claude Code que já tens. Corre <code>claude</code> num terminal e inicia sessão (ou{' '}
        <code>/login</code>). Para um segundo perfil, corre <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> uma vez e
        inicia sessão aí.
      </p>
      <h3>O telemóvel não chega ao endereço de rede local</h3>
      <p>Liga a Rede local nas Definições, confirma que os dois dispositivos estão na mesma rede Wi-Fi e permite o Node.js (ou a app CloudCC) na firewall.</p>
      <h3>As notificações não chegam ao telemóvel</h3>
      <p>O Web Push precisa de HTTPS (Tailscale ou um domínio personalizado). No iPhone e no iPad só funciona na app adicionada ao ecrã principal. Envia um teste em Definições › Notificações.</p>
      <h3>O microfone está bloqueado</h3>
      <p>Os browsers só permitem o microfone em endereços <code>https://</code> ou em <code>localhost</code>. Usa o Tailscale ou um domínio personalizado, ou abre o CloudCC no próprio computador.</p>
      <h3>O terminal não abre no macOS</h3>
      <p>Reinstala com <code>npm i -g cloudcc</code>; o CloudCC repara as permissões do auxiliar do terminal quando arranca.</p>
      <h3>O serviço não arranca no Linux depois de reiniciar</h3>
      <p>O lingering mantém os serviços de utilizador a correr sem uma sessão aberta. Corre <code>loginctl enable-linger $USER</code> (pode pedir a tua palavra-passe uma vez).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Isto é um produto oficial da Anthropic?</h3>
      <p>
        Não. O CloudCC é um projeto da comunidade e não está associado à Anthropic. Usa o Claude Agent SDK oficial e a tua
        própria sessão do Claude Code.
      </p>
      <h3>Custa alguma coisa?</h3>
      <p>O CloudCC é gratuito e open source. A tua utilização do Claude é cobrada como de costume pelo teu plano Claude ou chave de API.</p>
      <h3>O meu código passa por um servidor do CloudCC?</h3>
      <p>
        Não. O CloudCC corre no teu computador. Só sai de lá o que o Claude Code já envia à Anthropic. Com a Cloudflare ou o
        Tailscale, o tráfego passa pela tua própria conta na rede deles, encriptado, sem nenhum serviço CloudCC pelo meio.
      </p>
      <h3>Posso usá-lo com mais do que uma conta Claude?</h3>
      <p>Sim. Cada pasta <code>~/.claude*</code> é um perfil, cada sessão nova corre com o perfil que escolheres e a página de utilização mostra os limites de cada plano.</p>
      <h3>Preciso da app para computador?</h3>
      <p>Não. <code>npx cloudcc</code> dá-te o mesmo CloudCC no browser. A app acrescenta uma janela, um ícone na área de notificação e notificações nativas, e instala-se sem Node.js.</p>
      <h3>Onde reporto erros?</h3>
      <p>Abre uma issue no <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
