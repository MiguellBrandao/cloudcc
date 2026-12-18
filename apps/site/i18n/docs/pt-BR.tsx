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
  use: 'Usando o CloudCC',
  anywhere: 'Apps e acesso',
  reference: 'Referência',
};

const toc: DocsContent['toc'] = {
  install: 'Instalação',
  'first-run': 'Primeira execução',
  'sign-in': 'Como entrar',
  home: 'Projetos e chats',
  chat: 'O chat',
  terminal: 'Terminais',
  files: 'Arquivos',
  git: 'Git',
  plugins: 'Plugins, skills e conectores',
  'chrome-artifacts': 'Claude in Chrome e artefatos',
  accounts: 'Contas e uso',
  notifications: 'Notificações',
  settings: 'Configurações e idiomas',
  desktop: 'App para computador',
  phone: 'No celular',
  remote: 'Acesso remoto',
  service: 'Serviço em segundo plano',
  cli: 'Referência da CLI',
  config: 'Configuração e dados',
  security: 'Segurança',
  troubleshooting: 'Solução de problemas',
  faq: 'Perguntas frequentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentação',
    description:
      'Instale o CloudCC, configure, use o chat, os terminais, os arquivos e o Git, acesse pelo celular ou pelo seu próprio domínio e rode como serviço em segundo plano no macOS, Windows e Linux.',
  },
  eyebrow: 'Documentação',
  title: 'Documentação do CloudCC',
  onThisPage: 'Nesta página',
  backHome: 'Voltar para o início',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        O CloudCC é um pequeno servidor que roda no seu próprio computador, ao lado do Claude Code. Ele lê todas as pastas do
        Claude Code que você tem (<code>~/.claude</code>, <code>~/.claude-work</code>…), organiza as sessões em projetos e
        chats e oferece um app web completo: chat, terminais, arquivos e Git. Abra no navegador, no app para computador ou no
        celular. Seu código e suas conversas ficam no seu computador: não existe conta CloudCC nem servidor CloudCC no meio
        do caminho.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        No computador que roda o CloudCC você precisa do <a href={CLAUDE_CODE_DOCS}>Claude Code</a>{' '}
        <strong>instalado e logado</strong> (rode <code>claude</code> uma vez em um terminal). Depois escolha uma forma de
        instalar o CloudCC.
      </p>
      <h3>App para computador (recomendado)</h3>
      <p>
        Baixe o app para macOS, Windows ou Linux na <a href="/pt-BR/download/">página de downloads</a>. Ele instala tudo de
        que precisa, inclusive o próprio CloudCC, então você não precisa do Node.js. Veja <a href="#desktop">App para computador</a>.
      </p>
      <h3>Pelo terminal com npx</h3>
      <NpxBlock />
      <p>
        Precisa do Node.js 22 ou mais recente. O CloudCC inicia, encontra suas pastas do Claude e abre a página de
        configuração no navegador. Para instalar globalmente:
      </p>
      <GlobalInstallBlock />
      <h3>Scripts de instalação</h3>
      <p>macOS e Linux: verifica se você tem o Node.js 22+, instala o CloudCC com o npm e depois inicia.</p>
      <CurlBlock />
      <p>Windows (PowerShell): instala o Node.js com o winget se ele não estiver instalado e depois o CloudCC. O CloudCC em si não precisa de permissão de administrador.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>A primeira inicialização mostra um <strong>link de configuração de uso único</strong> e abre ele no navegador:</p>
      <FirstRunBlock />
      <p>
        O token no link garante que ninguém mais na sua rede assuma o CloudCC antes de você. Perdeu o link? Rode{' '}
        <code>cloudcc setup</code>. Em um computador sem tela (por exemplo via SSH), abra o link de outro dispositivo por um
        túnel SSH:
      </p>
      <SshTunnelBlock />
      <p>A configuração leva cerca de dois minutos:</p>
      <ol>
        <li>
          <strong>Conta.</strong> Um nome de usuário e uma senha com pelo menos 6 caracteres, com uma letra, um número e um
          símbolo. Ela não pode ser uma senha comum nem o seu nome de usuário. É armazenada como hash Argon2id.
        </li>
        <li>
          <strong>Segurança</strong> (opcional). Adicione uma chave de acesso (Face ID, Touch ID, Windows Hello ou uma chave
          de segurança) e/ou códigos de dois fatores de um app autenticador como 1Password, Google Authenticator ou Authy. Com
          dois fatores você recebe códigos de recuperação de uso único: guarde em um lugar seguro. Você também pode fazer isso
          depois nas Configurações.
        </li>
        <li>
          <strong>Perfis do Claude.</strong> Cada pasta <code>.claude*</code> com sessões é uma conta Claude. Escolha quais
          mostrar, dê nomes a elas e escolha o padrão. Com um único perfil, o seletor de perfis fica escondido.
        </li>
        <li>
          <strong>Conta Git.</strong> O CloudCC mostra a identidade Git local e o login da CLI do GitHub ou do GitLab
          (<code>gh</code>, <code>glab</code>) que encontrou, para você fazer push, pull e abrir pull requests de qualquer
          lugar.
        </li>
        <li>
          <strong>Sempre ativo.</strong> Inicie o CloudCC quando você fizer login (o serviço certo para o seu sistema é
          instalado, sem senha de administrador), mantenha o computador acordado enquanto o Claude trabalha e libere o acesso
          na sua rede local.
        </li>
        <li>
          <strong>App para computador</strong> (opcional, aparece em navegadores de computador). Um link para baixar o app, que
          se conecta a este mesmo CloudCC.
        </li>
        <li>
          <strong>Pronto.</strong> Escaneie o QR code com o celular para abrir o CloudCC nele.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Senha:</strong> entre com seu nome de usuário e senha.</li>
        <li>
          <strong>Dois fatores:</strong> se estiver ativado, o CloudCC pede em seguida o código de 6 dígitos do seu app
          autenticador. Um código de recuperação também funciona, uma vez cada.
        </li>
        <li>
          <strong>Chaves de acesso:</strong> escolha <strong>Entrar com uma chave de acesso</strong>. Os navegadores só
          permitem chaves de acesso em endereços <code>https://</code> e em <code>localhost</code>, e uma chave de acesso
          pertence ao endereço em que foi criada, então adicione uma para cada endereço que você usa (por exemplo seu endereço
          Tailscale e seu próprio domínio). Em um endereço <code>http://</code> simples da rede local, use a senha.
        </li>
        <li>
          <strong>No app para computador:</strong> a janela do app não consegue usar as chaves de acesso do sistema, então{' '}
          <strong>Entrar com uma chave de acesso</strong> abre seu navegador padrão, você confirma lá e o navegador devolve ao
          app um código de uso único (válido por 2 minutos). O navegador em si continua deslogado. Adicione novas chaves de
          acesso por um navegador.
        </li>
      </ul>
      <p>
        Cada dispositivo tem sua própria sessão por 30 dias. Veja os dispositivos e desconecte-os em{' '}
        <strong>Configurações › Segurança</strong>. Esqueceu a senha? Rode <code>cloudcc reset-password</code> no computador.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        O <strong>Início</strong> mostra o que está rodando agora (uma sessão esperando por você fica em destaque), os
        projetos recentes e os chats recentes. <strong>Projetos</strong>, <strong>Chats</strong> e <strong>Rodando</strong>{' '}
        têm páginas próprias, e <strong>Cmd/Ctrl+K</strong> pesquisa em tudo.
      </p>
      <ul>
        <li>
          Um <strong>projeto</strong> é uma pasta que parece código: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> e similares. As
          sessões em worktrees do Claude Code ficam agrupadas no projeto principal. Fixe, renomeie ou reclassifique qualquer um
          deles.
        </li>
        <li>Um <strong>chat</strong> é uma sessão iniciada em qualquer outro lugar (sua pasta pessoal, Downloads, pastas temporárias).</li>
        <li>
          <strong>Rodando</strong> lista as sessões iniciadas no CloudCC, as sessões rodando em um terminal ou IDE no mesmo
          computador e os terminais executando um comando.
        </li>
      </ul>
      <h3>Adicionar um projeto</h3>
      <ul>
        <li><strong>Abrir uma pasta</strong> do computador: navegue até ela ou cole um caminho como <code>~/code/app</code>.</li>
        <li>
          <strong>Clonar um repositório:</strong> escolha um dos seus repositórios do GitHub (pela CLI do GitHub, depois de{' '}
          <code>gh auth login</code>) ou cole qualquer URL git, https ou ssh.
        </li>
        <li><strong>Novo projeto:</strong> uma pasta vazia, com <code>git init</code> e um README se você quiser.</li>
      </ul>
      <p>
        Projetos novos e clones vão para a <strong>Pasta de projetos</strong>, que você pode mudar nas Configurações. Dentro
        de uma sessão, a barra no topo alterna entre <strong>Chat</strong>, <strong>Terminal</strong>,{' '}
        <strong>Arquivos</strong> e <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        O chat é desenhado como a extensão do Claude Code para o VS Code. Cada turno do Claude aparece como uma linha do tempo
        de linhas discretas de ferramentas, com diffs que você pode abrir. As sessões que você inicia aqui são sessões normais
        do Claude Code, então também aparecem na CLI e no seu IDE.
      </p>
      <h3>A caixa de mensagem</h3>
      <ul>
        <li>
          <strong>Modelo:</strong> <strong>Padrão</strong> deixa o Claude Code escolher o modelo, ou escolha Opus, Fable,
          Sonnet, Haiku e mais modelos. O mesmo menu tem o controle de <strong>Esforço</strong> (de Baixo a Máximo) e o{' '}
          <strong>Ultracode</strong>, em que o Claude planeja o trabalho e roda subagentes para ele (nos modelos compatíveis).
        </li>
        <li>
          <strong>Modo:</strong> <strong>Manual</strong> pergunta antes de edições e comandos, <strong>Aceitar edições</strong>{' '}
          edita os arquivos do projeto sem perguntar, <strong>Planejar</strong> explora e apresenta um plano antes de mudar
          qualquer coisa, e <strong>Auto</strong> executa o que considera de menor risco e bloqueia o resto. Clique no modo ou
          pressione <strong>Shift+Tab</strong> para mudar.
        </li>
        <li>
          <strong>Menu <code>/</code>:</strong> comandos e skills, com as skills do próprio projeto primeiro, além de anexar,
          compactar a conversa, exportar para Markdown, uso e mais.
        </li>
        <li><strong>Menções com <code>@</code>:</strong> digite <code>@</code> para mencionar um arquivo do projeto.</li>
        <li><strong>Anexos:</strong> anexe arquivos, ou cole e arraste imagens.</li>
        <li>
          <strong>Ditado por voz:</strong> toque no microfone para ditar. Escolha nas Configurações o ditado do próprio Claude
          Code ou o do navegador. Os navegadores só permitem o microfone em <code>https://</code> ou no computador que roda o
          CloudCC.
        </li>
        <li>Enquanto o Claude trabalha você pode continuar digitando: a mensagem entra na fila. O uso de contexto da sessão aparece ao lado da caixa.</li>
      </ul>
      <h3>Perguntas e aprovações</h3>
      <p>
        Quando o Claude faz uma pergunta, ela fica acima da caixa de mensagem: escolha uma ou mais respostas, digite a sua ou
        adicione uma observação. As aprovações de ferramentas oferecem <strong>Permitir</strong>,{' '}
        <strong>Sempre permitir</strong> ou <strong>Recusar</strong>. As regras de permissão do <code>settings.json</code> do
        seu Claude Code continuam valendo.
      </p>
      <h3>Mapa de agentes e painéis</h3>
      <p>
        O <strong>mapa de agentes</strong> mostra cada subagente ao vivo: o que ele está fazendo, quanto tempo levou e os
        tokens que usou, além da lista de tarefas do Claude. Outros painéis mostram o uso do plano, o status da sessão e o{' '}
        <code>CLAUDE.md</code> do projeto.
      </p>
      <h3>Avisos</h3>
      <p>
        Os avisos no chat explicam limites (um limite de 5 horas ou semanal perto de ser atingido ou atingido, e quando ele
        reinicia), erros (Claude Code deslogado, sobrecarga, cobrança) e por que um turno parou. Se uma sessão estiver aberta
        em outro app no computador, você pode acompanhá-la aqui; enviar uma mensagem continua a sessão pelo CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Cada projeto tem seus próprios terminais: shells reais (PTY) que vivem no servidor. Você vê as mesmas abas em todos os
        dispositivos, e eles continuam rodando depois que você fecha a página. Abra um terminal novo, um terminal em uma pasta
        ou a CLI do Claude Code.
      </p>
      <p>
        <strong>Abrir este chat na CLI</strong> continua o chat atual em uma aba de terminal. Enquanto o Claude roda lá, o
        chat web fica somente leitura e mostra uma barra <strong>Ir para o Terminal</strong>; ele volta a ser editável quando
        você sai do Claude no terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Navegue pelos arquivos do projeto e edite com destaque de sintaxe (<strong>Cmd/Ctrl+S</strong> salva). Envie, baixe,
        renomeie e exclua. O gerenciador de arquivos só abre caminhos dentro do projeto, inclusive links simbólicos.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Veja as alterações e os diffs, adicione arquivos ao stage e faça commit com uma mensagem escrita por você ou pelo
        Claude. Troque e crie branches, faça pull e push, leia o histórico e abra um pull request. O CloudCC usa a identidade
        Git e o login do <code>gh</code> ou do <code>glab</code> que já existem no computador.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        A página <strong>Plugins</strong> gerencia o que cada perfil do Claude pode usar: plugins instalados, marketplaces e
        seus catálogos, skills e conectores MCP com o status de cada um. Ative as coisas em todo lugar ou só em um projeto.
        Adicione conectores personalizados, edite skills ou envie uma skill em um zip. Instalar um plugin ou adicionar um
        conector que executa código no seu computador sempre pede confirmação antes.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Os chats podem usar o <strong>Claude in Chrome</strong> para trabalhar no seu navegador e publicar{' '}
        <strong>artefatos do Claude</strong> (páginas, apresentações e quadros brancos na sua conta claude.ai), como na CLI e
        na extensão do VS Code. Ative ou desative cada um por perfil em <strong>Configurações › Perfis do Claude</strong>. O
        Claude in Chrome segue a configuração do próprio Claude Code, a menos que você defina aqui.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Cada pasta <code>~/.claude*</code> é um perfil, e cada sessão nova roda com o perfil que você escolher.{' '}
        <strong>Conta e uso</strong> mostra os limites de cada plano (5 horas e semanal), os mesmos números do{' '}
        <code>/usage</code> no Claude Code. Para adicionar uma segunda conta, faça login no Claude Code uma vez com outra pasta
        de configuração:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        O CloudCC avisa quando o Claude precisa de aprovação, faz uma pergunta, termina ou para com um erro e, se você quiser,
        quando um subagente termina, um comando longo no terminal acaba ou o uso chega perto de um limite. Escolha os eventos
        em <strong>Configurações › Notificações</strong> e envie um teste por lá.
      </p>
      <ul>
        <li><strong>No app:</strong> avisos, uma contagem de não lidas no título da aba e um ponto no favicon.</li>
        <li><strong>No navegador:</strong> notificações do sistema enquanto a página está oculta.</li>
        <li>
          <strong>Web Push:</strong> enviadas do seu computador para o celular, mesmo com o CloudCC fechado nele. Precisa de
          HTTPS e, no iPhone e no iPad, funciona no app adicionado à Tela de Início.
        </li>
        <li><strong>App para computador:</strong> notificações nativas, também com a janela oculta.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Acesso remoto:</strong> rede local, Tailscale, domínio personalizado ou seu próprio proxy.</li>
        <li><strong>Segurança:</strong> senha, chaves de acesso, dois fatores e dispositivos conectados.</li>
        <li><strong>Notificações:</strong> eventos e dispositivos.</li>
        <li><strong>Perfis do Claude:</strong> nomes, perfil padrão, Claude in Chrome e artefatos.</li>
        <li><strong>Contas Git</strong> e a <strong>Pasta de projetos</strong>.</li>
        <li><strong>Sempre ativo:</strong> iniciar no login e manter o computador acordado.</li>
        <li><strong>Aparência:</strong> tema Grafite, Ardósia, Zinco ou Claro, cor de destaque, tamanho da interface e largura do chat.</li>
        <li><strong>Idioma</strong> e <strong>Ditado</strong>.</li>
      </ul>
      <p>
        O CloudCC fala 11 idiomas no app, neste site e na CLI: inglês, português (Portugal e Brasil), espanhol, francês,
        alemão, italiano, japonês, coreano, chinês tradicional e indonésio.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        O app para computador para macOS, Windows e Linux é uma janela nativa e um ícone na bandeja do sistema (barra de
        menus) por cima do serviço em segundo plano. Ele nunca roda um segundo servidor. Baixe na{' '}
        <a href="/pt-BR/download/">página de downloads</a>.
      </p>
      <h3>Este computador ou outro</h3>
      <p>
        Na primeira abertura, o app pergunta onde o CloudCC roda e guarda a resposta. Mude depois com{' '}
        <strong>Trocar conexão…</strong> no menu do app ou na bandeja.
      </p>
      <ul>
        <li>
          <strong>Usar este computador.</strong> Se ainda não houver CloudCC, o app instala o serviço em segundo plano com a
          cópia do CloudCC que vem dentro dele e abre a configuração na própria janela. Se o CloudCC já estiver instalado com
          o npm, o app encontra o serviço em execução e se conecta a ele, e pergunta antes de trocá-lo por uma cópia mais
          recente do app.
        </li>
        <li>
          <strong>Conectar a outro computador.</strong> Digite o endereço de um CloudCC rodando em outro lugar (um endereço
          Tailscale, seu próprio domínio ou um endereço da rede local como <code>http://192.168.1.64:4317</code>). O app
          verifica se o CloudCC responde lá, avisa antes de usar <code>http://</code> simples pela internet, e você entra como
          em um navegador. Nada é instalado neste computador. Os endereços recentes ficam salvos para reutilizar com um
          clique.
        </li>
      </ul>
      <h3>Bandeja e janela</h3>
      <p>
        <strong>Fechar a janela</strong> mantém o app na bandeja e o serviço rodando, para que o celular continue chegando
        ao computador. A bandeja mostra os chats rodando e as aprovações pendentes, e permite pausar ou retomar o serviço,
        abrir ao fazer login, verificar atualizações, sair do app, ou parar o serviço e sair. As notificações são nativas, e
        clicar em uma traz a janela de volta.
      </p>
      <h3>Atualizações</h3>
      <p>
        O app verifica as GitHub Releases. O Windows e o AppImage do Linux se atualizam sozinhos. No macOS o app avisa quando
        sai uma versão nova e abre a página de downloads. O serviço continua funcionando depois de uma atualização.
      </p>
      <h3>Primeira abertura</h3>
      <p>As versões ainda não são assinadas, então o sistema pergunta uma vez antes de abrir o app:</p>
      <ul>
        <li>
          <strong>macOS:</strong> clique com o botão direito no CloudCC em Aplicativos › Abrir, e depois em Abrir de novo. Ou
          tente abrir e vá em Ajustes do Sistema › Privacidade e Segurança › Abrir Mesmo Assim. Ou rode:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> se o SmartScreen disser &quot;O Windows protegeu o computador&quot;, clique em Mais informações › Executar assim mesmo.</li>
        <li><strong>Linux:</strong> torne o AppImage executável e rode, ou instale o deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Não existe app nas lojas: o CloudCC é um Progressive Web App. Abra o endereço do seu CloudCC no celular e adicione à
        tela inicial para ter um ícone e um app em tela cheia.
      </p>
      <ul>
        <li><strong>iPhone e iPad:</strong> no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</li>
        <li><strong>Android:</strong> no Chrome, abra o menu e toque em Instalar app.</li>
      </ul>
      <p>
        Em <code>http://</code> simples (por exemplo um endereço da rede local), o iPhone e o iPad ainda instalam o app, mas
        as notificações, as chaves de acesso e o microfone precisam de HTTPS, e o Chrome no Android só adiciona um atalho do
        navegador. Use o <a href="#remote">Tailscale ou um domínio personalizado</a> para ter HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        O CloudCC sempre escuta em <code>127.0.0.1</code>. Escolha de que outra forma acessá-lo em{' '}
        <strong>Configurações › Acesso remoto</strong>:
      </p>
      <table>
        <thead><tr><th>Opção</th><th>Você precisa de</th><th>Bom para</th></tr></thead>
        <tbody>
          <tr><td>Rede local</td><td>Nada</td><td>Um celular na mesma rede Wi-Fi (QR code)</td></tr>
          <tr><td>Tailscale</td><td>O app Tailscale em cada dispositivo</td><td>Acesso HTTPS privado, sem domínio</td></tr>
          <tr><td>Domínio personalizado (Cloudflare Tunnel)</td><td>Um domínio com DNS na Cloudflare</td><td>Seu próprio endereço em qualquer navegador, sem portas abertas</td></tr>
          <tr><td>Avançado</td><td>Seu próprio proxy reverso</td><td>Um VPS existente, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Rede local</h3>
      <p>
        Ative a <strong>Rede local</strong> e o CloudCC passa a escutar também no seu endereço da rede local (por exemplo{' '}
        <code>http://192.168.1.42:4317</code>). Escaneie o QR code com o celular. O localhost continua funcionando enquanto
        você ativa ou desativa a opção.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instale o <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> no computador e no celular, faça login nos dois com a mesma conta
        e escolha <strong>Tailscale</strong>. O CloudCC roda <code>tailscale serve</code> e fornece um endereço HTTPS como{' '}
        <code>https://my-pc.tail1234.ts.net</code> que só os seus dispositivos conseguem acessar.
      </p>
      <h3>Domínio personalizado com Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>
          Instale o <code>cloudflared</code> (no Linux, use os <a href={CLOUDFLARED_LINUX}>pacotes para Linux</a>):
          <CloudflaredBlock />
        </li>
        <li>
          O DNS do seu domínio precisa estar na Cloudflare (o plano gratuito basta). O domínio continua registrado onde está;
          você só troca os nameservers. Confira se os registros do seu site e do seu e-mail foram importados.
        </li>
        <li>
          No CloudCC, escolha <strong>Domínio personalizado</strong>, faça login na Cloudflare, escolha o domínio e digite um
          hostname como <code>claude.example.com</code>.
        </li>
      </ol>
      <p>O CloudCC cria o túnel e o registro DNS e mantém o túnel rodando, inclusive depois de reiniciar. Nenhuma porta é aberta no seu roteador.</p>
      <h3>Avançado: use seu próprio proxy</h3>
      <p>Aponte qualquer proxy reverso para a porta local e informe o endereço dele como <strong>URL pública</strong>. Com o Caddy:</p>
      <CaddyBlock />
      <p>Confira se o proxy encaminha WebSockets: os chats e os terminais precisam deles (o Caddy e as versões recentes do nginx fazem isso).</p>
      <p>
        <strong>Observação:</strong> expor o CloudCC na internet torna pública a página de login dele. Use uma senha forte e
        adicione uma chave de acesso ou dois fatores.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        O CloudCC pode iniciar quando você faz login e reiniciar se parar. A configuração inicial oferece isso, ou rode{' '}
        <code>cloudcc service install</code>. Ele é instalado <strong>só para o seu usuário</strong>, então nunca pede senha
        de administrador.
      </p>
      <table>
        <thead><tr><th>Sistema</th><th>Como inicia</th><th>Mantém acordado com</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarefa do Agendador de Tarefas <code>CloudCC</code> no logon (janela oculta)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidade de usuário do systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Se você iniciou o CloudCC com <code>npx</code>, instalar o serviço primeiro instala o CloudCC globalmente, para que o
        serviço não dependa do cache temporário do npm. Manter o computador acordado pode ser desativado nas Configurações.
      </p>
      <h3>Depois de reiniciar</h3>
      <p>
        Reiniciar o CloudCC (ou o computador) fecha os chats e os terminais que rodam dentro dele. Os chats que estavam no
        meio de um turno mostram por que o Claude parou e um botão <strong>Continuar</strong>, e uma mensagem enviada a um chat
        fechado pela reinicialização retoma a sessão em vez de falhar.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>O que faz</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Inicia o CloudCC (o mesmo que <code>cloudcc start</code>). Se ele já estiver rodando na porta, só abre.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Inicia em uma porta (padrão 4317) e endereço (padrão <code>127.0.0.1</code>, ou <code>0.0.0.0</code> com o acesso pela rede local ativado), sem abrir o navegador se você quiser.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mostra (e abre) o link de configuração de uso único.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Mostra se o CloudCC está rodando.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Instala o serviço em segundo plano e inicia.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Remove o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Mostra o estado do serviço.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Inicia o serviço em segundo plano.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Para o serviço (ele inicia de novo no seu próximo login).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define uma nova senha. Também desativa os dois fatores e desconecta todos os dispositivos.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Ajuda de um comando.</td></tr>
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
      <p>O CloudCC guarda os próprios dados em <code>~/.cloudcc</code> (ou <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Caminho</th><th>O quê</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Conta (hash Argon2), chaves de acesso, sessões dos dispositivos, perfis, projetos salvos e configurações de acesso remoto. Só você pode ler.</td></tr>
          <tr><td><code>meta.json</code></td><td>Fixados, sessões renomeadas e ajustes de projetos.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Configurações de notificações, inscrições Web Push e chaves VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chats que uma reinicialização cortou no meio de um turno.</td></tr>
          <tr><td><code>icons/</code></td><td>Ícones de plugins e conectores em cache.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token que o app para computador usa para ler o estado da bandeja.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Saída do serviço em segundo plano.</td></tr>
        </tbody>
      </table>
      <p>
        O CloudCC <strong>lê</strong> os arquivos de sessão do Claude Code e nunca os edita; os fixados e os nomes ficam em{' '}
        <code>meta.json</code>.
      </p>
      <h3>Variáveis de ambiente</h3>
      <table>
        <thead><tr><th>Variável</th><th>Padrão</th><th>Significado</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Onde o CloudCC guarda os dados.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Sua pasta pessoal</td><td>Pasta onde os perfis <code>.claude*</code> são procurados.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Idioma do sistema</td><td>Idioma da CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Incluído no Agent SDK</td><td>Caminho do binário do Claude Code usado nos comandos de plugins.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Não definida</td><td>Recusa instalar, iniciar ou parar o serviço em segundo plano nesta execução.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Não definida</td><td>Mostra os erros do servidor, os erros de notificações e o stderr do Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>O CloudCC dá a quem faz login um terminal no seu computador. Ele foi feito pensando nisso:</p>
      <ul>
        <li><strong>Só localhost por padrão.</strong> A rede local e o acesso remoto precisam ser ativados por você.</li>
        <li><strong>Link de configuração de uso único:</strong> só quem consegue ver o seu terminal pode criar a conta.</li>
        <li><strong>Senhas:</strong> pelo menos 6 caracteres com uma letra, um número e um símbolo, comparadas com senhas comuns e com o seu nome de usuário, com hash Argon2id.</li>
        <li><strong>Chaves de acesso</strong> (WebAuthn) e <strong>dois fatores</strong> com qualquer app TOTP, além de códigos de recuperação de uso único.</li>
        <li><strong>Bloqueio:</strong> 5 tentativas de login com falha (senha ou chave de acesso) bloqueiam o login por 15 minutos.</li>
        <li><strong>Sessões por dispositivo:</strong> cookies HttpOnly e SameSite de 30 dias, listadas nas Configurações e revogáveis uma a uma. Trocar a senha desconecta todos os outros dispositivos.</li>
        <li><strong>Proteção entre sites:</strong> requisições que mudam estado e WebSockets precisam vir da própria página do CloudCC.</li>
        <li><strong>Os arquivos ficam dentro dos projetos:</strong> o gerenciador de arquivos recusa caminhos fora do projeto, inclusive links simbólicos.</li>
        <li><strong>Código só roda quando você manda:</strong> instalar plugins ou adicionar servidores MCP stdio pede confirmação antes.</li>
        <li><strong>As permissões do Claude continuam valendo:</strong> os modos e as regras do seu <code>settings.json</code> funcionam como na CLI; as aprovações simplesmente aparecem no navegador.</li>
      </ul>
      <p>Encontrou uma vulnerabilidade? Veja o <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>O navegador não abriu</h3>
      <p>Copie o link mostrado no terminal. Perdeu? Rode <code>cloudcc setup</code>.</p>
      <h3>A porta 4317 já está em uso</h3>
      <p>
        Rode <code>cloudcc start --port 4318</code>. Se o próprio CloudCC já estiver rodando (por exemplo como serviço),{' '}
        <code>cloudcc</code> só abre ele. <code>cloudcc service status</code> mostra o que está instalado e rodando.
      </p>
      <h3>Esqueci minha senha ou perdi meu celular</h3>
      <p>No computador, rode <code>cloudcc reset-password</code>. Também desativa os dois fatores e desconecta todos os dispositivos.</p>
      <h3>&quot;Não conectado ao Claude&quot; ou erros de autenticação em um chat</h3>
      <p>
        O CloudCC usa o login do Claude Code que você já tem. Rode <code>claude</code> em um terminal e faça login (ou{' '}
        <code>/login</code>). Para um segundo perfil, rode <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> uma vez e faça
        login nele.
      </p>
      <h3>Meu celular não acessa o endereço da rede local</h3>
      <p>Ative a Rede local nas Configurações, confira se os dois dispositivos estão na mesma rede Wi-Fi e libere o Node.js (ou o app CloudCC) no firewall.</p>
      <h3>As notificações não chegam no meu celular</h3>
      <p>O Web Push precisa de HTTPS (Tailscale ou um domínio personalizado). No iPhone e no iPad ele só funciona no app adicionado à Tela de Início. Envie um teste em Configurações › Notificações.</p>
      <h3>O microfone está bloqueado</h3>
      <p>Os navegadores só permitem o microfone em endereços <code>https://</code> ou em <code>localhost</code>. Use o Tailscale ou um domínio personalizado, ou abra o CloudCC no próprio computador.</p>
      <h3>O terminal não abre no macOS</h3>
      <p>Reinstale com <code>npm i -g cloudcc</code>; o CloudCC corrige as permissões do auxiliar do terminal quando inicia.</p>
      <h3>O serviço não inicia no Linux depois de reiniciar</h3>
      <p>O lingering mantém os serviços de usuário rodando sem uma sessão aberta. Rode <code>loginctl enable-linger $USER</code> (pode pedir sua senha uma vez).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Este é um produto oficial da Anthropic?</h3>
      <p>
        Não. O CloudCC é um projeto da comunidade e não tem vínculo com a Anthropic. Ele usa o Claude Agent SDK oficial e o
        seu próprio login do Claude Code.
      </p>
      <h3>Custa alguma coisa?</h3>
      <p>O CloudCC é gratuito e open source. Seu uso do Claude é cobrado normalmente pelo seu plano Claude ou chave de API.</p>
      <h3>Meu código passa por um servidor do CloudCC?</h3>
      <p>
        Não. O CloudCC roda no seu computador. Só sai dele o que o Claude Code já envia para a Anthropic. Com a Cloudflare ou
        o Tailscale, o tráfego passa pela sua própria conta na rede deles, criptografado, sem nenhum serviço CloudCC no meio.
      </p>
      <h3>Posso usar com mais de uma conta Claude?</h3>
      <p>Sim. Cada pasta <code>~/.claude*</code> é um perfil, cada sessão nova roda com o perfil que você escolher e a página de uso mostra os limites de cada plano.</p>
      <h3>Preciso do app para computador?</h3>
      <p>Não. <code>npx cloudcc</code> oferece o mesmo CloudCC no navegador. O app adiciona uma janela, um ícone na bandeja e notificações nativas, e instala sem Node.js.</p>
      <h3>Onde relato bugs?</h3>
      <p>Abra uma issue no <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
