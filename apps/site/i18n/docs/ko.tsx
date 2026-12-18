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
  start: '시작하기',
  use: 'CloudCC 사용하기',
  anywhere: '앱과 접속',
  reference: '참고 자료',
};

const toc: DocsContent['toc'] = {
  install: '설치',
  'first-run': '처음 실행하기',
  'sign-in': '로그인',
  home: '프로젝트와 채팅',
  chat: '채팅',
  terminal: '터미널',
  files: '파일',
  git: 'Git',
  plugins: 'Plugin, Skill, 커넥터',
  'chrome-artifacts': 'Claude in Chrome과 아티팩트',
  accounts: '계정 및 사용량',
  notifications: '알림',
  settings: '설정과 언어',
  desktop: '데스크톱 앱',
  phone: '휴대폰에서 사용하기',
  remote: '원격 액세스',
  service: '백그라운드 서비스',
  cli: 'CLI 레퍼런스',
  config: '구성과 데이터',
  security: '보안',
  troubleshooting: '문제 해결',
  faq: '자주 묻는 질문',
};

const docs: DocsContent = {
  meta: {
    title: '문서',
    description:
      'CloudCC를 설치하고 설정하는 방법, 채팅, 터미널, 파일, Git을 사용하는 방법, 휴대폰이나 내 도메인에서 접속하는 방법, macOS, Windows, Linux에서 백그라운드 서비스로 실행하는 방법을 안내합니다.',
  },
  eyebrow: '문서',
  title: 'CloudCC 문서',
  onThisPage: '이 페이지의 내용',
  backHome: '홈으로 돌아가기',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC는 내 컴퓨터에서 Claude Code와 함께 실행되는 작은 서버입니다. 가지고 있는 모든 Claude Code 폴더(
        <code>~/.claude</code>, <code>~/.claude-work</code>…)를 읽어 세션을 프로젝트와 채팅으로 정리하고, 채팅, 터미널, 파일,
        Git을 갖춘 완전한 웹 앱을 제공합니다. 브라우저, 데스크톱 앱, 휴대폰에서 열 수 있습니다. 코드와 대화는 내 컴퓨터에 그대로
        남습니다. CloudCC 계정도 없고, 중간에 CloudCC 서버도 없습니다.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        CloudCC를 실행할 컴퓨터에는 <a href={CLAUDE_CODE_DOCS}>Claude Code</a>가{' '}
        <strong>설치되어 있고 로그인되어 있어야</strong> 합니다(터미널에서 <code>claude</code>를 한 번 실행하세요). 그다음
        아래 방법 중 하나로 CloudCC를 설치하세요.
      </p>
      <h3>데스크톱 앱(권장)</h3>
      <p>
        <a href="/ko/download/">다운로드 페이지</a>에서 macOS, Windows, Linux용 앱을 받으세요. CloudCC 자체를 포함해 필요한
        것을 모두 앱이 설치하므로 Node.js가 필요 없습니다. <a href="#desktop">데스크톱 앱</a>을 참고하세요.
      </p>
      <h3>터미널에서 npx로</h3>
      <NpxBlock />
      <p>
        Node.js 22 이상이 필요합니다. CloudCC가 시작되고, Claude 폴더를 찾은 뒤 브라우저에서 설정 페이지를 엽니다. 대신 전역으로
        설치하려면 다음을 실행하세요.
      </p>
      <GlobalInstallBlock />
      <h3>설치 스크립트</h3>
      <p>macOS와 Linux: Node.js 22 이상이 있는지 확인하고, npm으로 CloudCC를 설치한 다음 실행합니다.</p>
      <CurlBlock />
      <p>Windows(PowerShell): Node.js가 없으면 winget으로 설치한 다음 CloudCC를 설치합니다. CloudCC 자체에는 관리자 권한이 필요 없습니다.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>처음 시작하면 <strong>한 번만 쓸 수 있는 설정 링크</strong>가 출력되고 브라우저에서 열립니다.</p>
      <FirstRunBlock />
      <p>
        링크에 든 토큰 덕분에 같은 네트워크의 다른 사람이 나보다 먼저 CloudCC를 차지할 수 없습니다. 링크를 잃어버렸다면{' '}
        <code>cloudcc setup</code>을 실행하세요. 화면이 없는 컴퓨터(예: SSH로 접속한 컴퓨터)에서는 SSH 터널을 통해 다른
        기기에서 링크를 여세요.
      </p>
      <SshTunnelBlock />
      <p>설정은 2분 정도 걸립니다.</p>
      <ol>
        <li>
          <strong>계정.</strong> 사용자 이름과, 문자, 숫자, 기호를 포함한 6자 이상의 비밀번호를 정합니다. 흔한 비밀번호나 사용자
          이름과 같은 비밀번호는 쓸 수 없습니다. 비밀번호는 Argon2id 해시로 저장됩니다.
        </li>
        <li>
          <strong>보안</strong>(선택). 패스키(Face ID, Touch ID, Windows Hello 또는 보안 키)를 추가하거나, 1Password, Google
          Authenticator, Authy 같은 인증 앱의 2단계 인증 코드를 켤 수 있습니다. 2단계 인증을 켜면 한 번만 쓸 수 있는 복구 코드를
          받으니 안전한 곳에 보관하세요. 나중에 설정에서 할 수도 있습니다.
        </li>
        <li>
          <strong>Claude 프로필.</strong> 세션이 있는 <code>.claude*</code> 폴더 하나가 Claude 계정 하나입니다. 표시할 프로필을
          고르고, 이름을 붙이고, 기본 프로필을 정하세요. 프로필이 하나뿐이면 프로필 전환기는 표시되지 않습니다.
        </li>
        <li>
          <strong>Git 계정.</strong> CloudCC가 찾은 로컬 Git 신원과 GitHub 또는 GitLab CLI 로그인(<code>gh</code>,{' '}
          <code>glab</code>)을 보여 줍니다. 덕분에 어디서든 push, pull, 풀 리퀘스트 생성을 할 수 있습니다.
        </li>
        <li>
          <strong>상시 실행.</strong> 로그인할 때 CloudCC를 시작하고(시스템에 맞는 서비스를 설치하며 관리자 비밀번호는 필요
          없습니다), Claude가 작업하는 동안 컴퓨터가 잠들지 않게 하고, 로컬 네트워크 접속을 엽니다.
        </li>
        <li>
          <strong>데스크톱 앱</strong>(선택, 데스크톱 브라우저에서만 표시). 이 CloudCC에 연결되는 앱의 다운로드 링크입니다.
        </li>
        <li>
          <strong>완료.</strong> 휴대폰으로 QR 코드를 스캔하면 휴대폰에서 CloudCC가 열립니다.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>비밀번호:</strong> 사용자 이름과 비밀번호로 로그인합니다.</li>
        <li>
          <strong>2단계 인증:</strong> 켜져 있으면 CloudCC가 이어서 인증 앱의 6자리 코드를 요청합니다. 대신 복구 코드를 쓸 수도
          있으며, 각 코드는 한 번만 쓸 수 있습니다.
        </li>
        <li>
          <strong>패스키:</strong> <strong>패스키로 로그인</strong>을 선택하세요. 브라우저는 <code>https://</code> 주소와{' '}
          <code>localhost</code>에서만 패스키를 허용하고, 패스키는 만든 주소에 묶입니다. 그러니 사용하는 주소마다 하나씩
          추가하세요(예: Tailscale 주소와 내 도메인). 일반 <code>http://</code> LAN 주소에서는 비밀번호를 사용하세요.
        </li>
        <li>
          <strong>데스크톱 앱에서:</strong> 앱 창은 시스템 패스키를 쓸 수 없으므로 <strong>패스키로 로그인</strong>을 누르면
          기본 브라우저가 열립니다. 거기서 확인하면 브라우저가 한 번만 쓸 수 있는 코드(2분간 유효)를 앱에 넘겨 줍니다. 브라우저
          자체는 로그인되지 않은 상태로 남습니다. 새 패스키는 브라우저에서 추가하세요.
        </li>
      </ul>
      <p>
        기기마다 30일 동안 유지되는 별도의 세션이 생깁니다. 기기 목록 확인과 로그아웃은 <strong>설정 › 보안</strong>에서 할 수
        있습니다. 비밀번호를 잊었다면 컴퓨터에서 <code>cloudcc reset-password</code>를 실행하세요.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>홈</strong>에는 지금 실행 중인 것(나를 기다리는 세션은 강조 표시됩니다), 최근 프로젝트, 최근 채팅이 표시됩니다.{' '}
        <strong>프로젝트</strong>, <strong>채팅</strong>, <strong>실행 중</strong>에는 각각 전용 페이지가 있고,{' '}
        <strong>Cmd/Ctrl+K</strong>로 모든 것을 검색할 수 있습니다.
      </p>
      <ul>
        <li>
          <strong>프로젝트</strong>는 코드처럼 보이는 폴더입니다. <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> 등이 기준입니다.
          Claude Code worktree 안의 세션은 원래 프로젝트 아래에 묶입니다. 어느 것이든 고정하거나, 이름을 바꾸거나, 분류를 바꿀
          수 있습니다.
        </li>
        <li><strong>채팅</strong>은 그 밖의 위치(홈 폴더, 다운로드, 임시 작업 폴더)에서 시작한 세션입니다.</li>
        <li>
          <strong>실행 중</strong>에는 CloudCC에서 시작한 세션, 같은 컴퓨터의 터미널이나 IDE에서 실행 중인 세션, 명령을 실행
          중인 터미널이 표시됩니다.
        </li>
      </ul>
      <h3>프로젝트 추가하기</h3>
      <ul>
        <li><strong>폴더 열기:</strong> 컴퓨터에서 폴더를 찾아보거나 <code>~/code/app</code> 같은 경로를 붙여 넣습니다.</li>
        <li>
          <strong>저장소 클론:</strong> 내 GitHub 저장소 중 하나를 고르거나(GitHub CLI 사용, 먼저 <code>gh auth login</code>{' '}
          필요) https 또는 ssh git URL을 붙여 넣습니다.
        </li>
        <li><strong>새 프로젝트:</strong> 빈 폴더를 만들고, 원하면 <code>git init</code>과 README도 만듭니다.</li>
      </ul>
      <p>
        새 프로젝트와 클론은 <strong>프로젝트 폴더</strong>에 저장되며, 이 위치는 설정에서 바꿀 수 있습니다. 세션 안에서는 상단
        막대에서 <strong>채팅</strong>, <strong>터미널</strong>, <strong>파일</strong>, <strong>Git</strong> 사이를 전환합니다.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        채팅은 VS Code용 Claude Code 확장 프로그램과 같은 모습입니다. Claude의 각 턴은 차분한 도구 행이 이어지는 타임라인으로
        보이고, diff를 열어 볼 수 있습니다. 여기서 시작한 세션은 일반 Claude Code 세션이므로 CLI와 IDE에도 나타납니다.
      </p>
      <h3>메시지 입력창</h3>
      <ul>
        <li>
          <strong>모델:</strong> <strong>기본값</strong>은 Claude Code가 모델을 고르게 합니다. Opus, Fable, Sonnet, Haiku 등
          다른 모델을 고를 수도 있습니다. 같은 메뉴에 <strong>사고 수준</strong> 슬라이더(Low부터 Max까지)와{' '}
          <strong>Ultracode</strong>가 있습니다. Ultracode에서는 Claude가 작업을 계획하고 서브 에이전트를 실행합니다(지원하는
          모델에서만).
        </li>
        <li>
          <strong>모드:</strong> <strong>수동</strong>은 편집과 명령 전에 묻고, <strong>편집 수락</strong>은 프로젝트 파일을 묻지
          않고 편집하고, <strong>계획</strong>은 무엇이든 바꾸기 전에 탐색하고 계획을 제시하며, <strong>자동</strong>은 위험이
          낮다고 판단한 작업은 실행하고 나머지는 막습니다. 모드를 클릭하거나 <strong>Shift+Tab</strong>을 눌러 바꿉니다.
        </li>
        <li>
          <strong><code>/</code> 메뉴:</strong> 명령과 Skill(프로젝트 자체의 Skill이 먼저 표시)에 더해 파일 첨부, 대화 압축,
          Markdown으로 내보내기, 사용량 등이 있습니다.
        </li>
        <li><strong><code>@</code> 멘션:</strong> <code>@</code>를 입력하면 프로젝트의 파일을 멘션할 수 있습니다.</li>
        <li><strong>첨부:</strong> 파일을 첨부하거나 이미지를 붙여 넣거나 끌어다 놓을 수 있습니다.</li>
        <li>
          <strong>받아쓰기:</strong> 마이크를 탭해서 말하세요. Claude Code 자체 받아쓰기와 브라우저 받아쓰기 중 무엇을 쓸지는
          설정에서 고릅니다. 브라우저는 <code>https://</code> 주소나 CloudCC를 실행하는 컴퓨터에서만 마이크를 허용합니다.
        </li>
        <li>Claude가 작업하는 동안에도 계속 입력할 수 있으며, 메시지는 대기열에 들어갑니다. 세션의 컨텍스트 사용량은 입력창 옆에 표시됩니다.</li>
      </ul>
      <h3>질문과 승인</h3>
      <p>
        Claude가 질문하면 메시지 입력창 위에 표시됩니다. 답을 하나 이상 고르거나, 직접 입력하거나, 메모를 덧붙일 수 있습니다.
        도구 승인에서는 <strong>허용</strong>, <strong>항상 허용</strong>, <strong>거부</strong> 중에서 고릅니다. Claude Code{' '}
        <code>settings.json</code>의 권한 규칙은 그대로 적용됩니다.
      </p>
      <h3>에이전트 맵과 패널</h3>
      <p>
        <strong>에이전트 맵</strong>은 모든 서브 에이전트를 실시간으로 보여 줍니다. 무엇을 하는지, 얼마나 걸렸는지, 토큰을 얼마나
        썼는지와 함께 Claude의 작업 목록도 볼 수 있습니다. 다른 패널에서는 요금제 사용량, 세션 상태, 프로젝트의{' '}
        <code>CLAUDE.md</code>를 보여 줍니다.
      </p>
      <h3>안내 메시지</h3>
      <p>
        채팅 안의 안내 메시지는 한도(5시간 또는 주간 한도에 가까워졌거나 도달했는지, 언제 초기화되는지), 오류(Claude Code에
        로그인하지 않음, 과부하, 결제), 턴이 멈춘 이유를 알려 줍니다. 컴퓨터의 다른 앱에서 세션이 열려 있으면 여기서 따라 볼 수
        있으며, 메시지를 보내면 CloudCC에서 이어서 진행합니다.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        프로젝트마다 자체 터미널이 있습니다. 서버에서 동작하는 실제 셸(PTY)입니다. 어느 기기에서나 같은 탭이 보이고, 페이지를
        닫아도 계속 실행됩니다. 새 터미널, 특정 폴더의 터미널, Claude Code CLI를 열 수 있습니다.
      </p>
      <p>
        <strong>이 채팅을 CLI에서 열기</strong>를 누르면 현재 채팅을 터미널 탭에서 이어 갑니다. 그곳에서 Claude가 실행되는
        동안 웹 채팅은 읽기 전용이 되고 <strong>터미널로 이동</strong> 막대가 표시됩니다. 터미널에서 Claude를 종료하면 다시
        편집할 수 있습니다.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        프로젝트 파일을 둘러보고 구문 강조와 함께 편집할 수 있습니다(<strong>Cmd/Ctrl+S</strong>로 저장). 업로드, 다운로드, 이름
        바꾸기, 삭제도 할 수 있습니다. 파일 관리자는 프로젝트 안의 경로만 엽니다(심볼릭 링크 포함).
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        변경 사항과 diff를 보고, 파일을 스테이징하고, 직접 쓰거나 Claude가 써 준 메시지로 커밋하세요. 브랜치 전환과 생성, pull,
        push, 기록 보기, 풀 리퀘스트 열기도 할 수 있습니다. CloudCC는 컴퓨터에 이미 있는 Git 신원과 <code>gh</code> 또는{' '}
        <code>glab</code> 로그인을 사용합니다.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        <strong>Plugin</strong> 페이지에서 각 Claude 프로필이 쓸 수 있는 것을 관리합니다. 설치된 Plugin, Marketplace와 그
        카탈로그, Skill, MCP 커넥터와 그 상태입니다. 모든 곳에서 켜거나 한 프로젝트에서만 켤 수 있습니다. 사용자 지정 커넥터를
        추가하고, Skill을 편집하거나 zip으로 Skill을 업로드할 수 있습니다. 내 컴퓨터에서 코드를 실행하는 Plugin을 설치하거나
        커넥터를 추가할 때는 항상 먼저 확인을 요청합니다.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        CLI와 VS Code 확장 프로그램처럼, 채팅에서 <strong>Claude in Chrome</strong>으로 브라우저에서 작업하고{' '}
        <strong>Claude 아티팩트</strong>(claude.ai 계정의 페이지, 슬라이드, 화이트보드)를 게시할 수 있습니다. 각각은 프로필별로{' '}
        <strong>설정 › Claude 프로필</strong>에서 켜고 끕니다. 여기서 정하지 않으면 Claude in Chrome은 Claude Code 자체 설정을
        따릅니다.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        <code>~/.claude*</code> 폴더 하나가 프로필 하나이며, 새 세션은 선택한 프로필로 실행됩니다.{' '}
        <strong>계정 및 사용량</strong>에는 각 요금제의 한도(5시간과 주간)가 표시되며, Claude Code의 <code>/usage</code>와 같은
        수치입니다. 두 번째 계정을 추가하려면 다른 구성 폴더로 Claude Code에 한 번 로그인하세요.
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC는 Claude가 승인을 기다릴 때, 질문할 때, 작업을 마쳤을 때, 오류로 멈췄을 때 알려 줍니다. 선택적으로 서브 에이전트가
        끝났을 때, 오래 걸리는 터미널 명령이 끝났을 때, 사용량이 한도에 가까울 때도 알릴 수 있습니다. 알림을 받을 이벤트는{' '}
        <strong>설정 › 알림</strong>에서 고르고, 그곳에서 테스트 알림을 보낼 수 있습니다.
      </p>
      <ul>
        <li><strong>앱 안에서:</strong> 토스트, 탭 제목의 읽지 않은 개수, 파비콘의 점.</li>
        <li><strong>브라우저에서:</strong> 페이지가 숨겨져 있을 때 시스템 알림.</li>
        <li>
          <strong>Web Push:</strong> 컴퓨터에서 휴대폰으로 보내며, 휴대폰에서 CloudCC를 닫아 두어도 도착합니다. HTTPS가 필요하고,
          iPhone과 iPad에서는 홈 화면에 추가한 앱에서 작동합니다.
        </li>
        <li><strong>데스크톱 앱:</strong> 네이티브 알림이며, 창이 숨겨져 있을 때도 도착합니다.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>원격 액세스:</strong> 로컬 네트워크, Tailscale, 내 도메인 또는 직접 구성한 프록시.</li>
        <li><strong>보안:</strong> 비밀번호, 패스키, 2단계 인증, 로그인된 기기.</li>
        <li><strong>알림:</strong> 이벤트와 기기.</li>
        <li><strong>Claude 프로필:</strong> 이름, 기본 프로필, Claude in Chrome, 아티팩트.</li>
        <li><strong>Git 계정</strong>과 <strong>프로젝트 폴더</strong>.</li>
        <li><strong>상시 실행:</strong> 로그인 시 시작, 컴퓨터 절전 방지.</li>
        <li><strong>화면 표시:</strong> Graphite, Slate, Zinc, 라이트 테마, 강조 색상, 인터페이스 크기, 채팅 너비.</li>
        <li><strong>언어</strong>와 <strong>받아쓰기</strong>.</li>
      </ul>
      <p>
        CloudCC의 앱, 이 사이트, CLI는 11개 언어를 지원합니다. 영어, 포르투갈어(포르투갈과 브라질), 스페인어, 프랑스어, 독일어,
        이탈리아어, 일본어, 한국어, 중국어 번체, 인도네시아어입니다.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        macOS, Windows, Linux용 데스크톱 앱은 백그라운드 서비스 위에서 동작하는 네이티브 창과 트레이(메뉴 막대) 아이콘입니다. 두
        번째 서버를 실행하는 일은 없습니다. <a href="/ko/download/">다운로드 페이지</a>에서 받으세요.
      </p>
      <h3>이 컴퓨터 또는 다른 컴퓨터</h3>
      <p>
        처음 실행할 때 CloudCC를 어디에서 실행할지 묻고 그 선택을 기억합니다. 나중에 앱 메뉴나 트레이의{' '}
        <strong>연결 전환…</strong>으로 바꿀 수 있습니다.
      </p>
      <ul>
        <li>
          <strong>이 컴퓨터 사용.</strong> 아직 CloudCC가 없으면 앱이 내장된 CloudCC로 백그라운드 서비스를 설치하고 자체 창에서
          설정을 엽니다. npm으로 CloudCC를 이미 설치했다면 실행 중인 서비스를 찾아 연결하고, 앱에 들어 있는 새 버전으로 바꾸기
          전에 묻습니다.
        </li>
        <li>
          <strong>다른 컴퓨터에 연결.</strong> 다른 곳에서 실행 중인 CloudCC의 주소(Tailscale 주소, 내 도메인 또는{' '}
          <code>http://192.168.1.64:4317</code> 같은 LAN 주소)를 입력하세요. 앱은 그 주소에서 CloudCC가 응답하는지 확인하고,
          인터넷을 거치는 일반 <code>http://</code> 주소라면 경고합니다. 그다음 브라우저에서처럼 로그인하면 됩니다. 이 컴퓨터에는
          아무것도 설치되지 않습니다. 최근 주소가 저장되어 클릭 한 번으로 다시 쓸 수 있습니다.
        </li>
      </ul>
      <h3>트레이와 창</h3>
      <p>
        <strong>창을 닫아도</strong> 앱은 트레이에 남고 서비스도 계속 실행되므로, 휴대폰에서 계속 컴퓨터에 접속할 수 있습니다.
        트레이에는 실행 중인 채팅과 대기 중인 승인이 표시되며, 서비스 일시 중지와 재개, 로그인 시 열기, 업데이트 확인, 앱 종료,
        서비스 중지 후 종료를 할 수 있습니다. 알림은 네이티브 알림이며, 클릭하면 창이 다시 열립니다.
      </p>
      <h3>업데이트</h3>
      <p>
        앱은 GitHub Releases를 확인합니다. Windows와 Linux AppImage는 그 자리에서 업데이트됩니다. macOS에서는 새 버전이 나오면
        앱이 알려 주고 다운로드 페이지를 엽니다. 업데이트 후에도 서비스는 계속 작동합니다.
      </p>
      <h3>처음 실행</h3>
      <p>빌드에 아직 서명이 없어서, 앱을 열기 전에 시스템이 한 번 확인을 요청합니다.</p>
      <ul>
        <li>
          <strong>macOS:</strong> 응용 프로그램 폴더에서 CloudCC를 오른쪽 클릭하고 &apos;열기&apos;를 선택한 다음 다시 &apos;열기&apos;를
          클릭하세요. 또는 한 번 열어 본 뒤 시스템 설정 › 개인정보 보호 및 보안 › &apos;그래도 열기&apos;를 선택하세요. 또는 다음을
          실행하세요.
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> SmartScreen에 &quot;Windows의 PC 보호&quot;가 표시되면 추가 정보 › 실행을 클릭하세요.</li>
        <li><strong>Linux:</strong> AppImage에 실행 권한을 주고 실행하거나 deb를 설치하세요.</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        앱 스토어 앱은 없습니다. CloudCC는 프로그레시브 웹 앱(PWA)입니다. 휴대폰에서 CloudCC 주소를 열고 홈 화면에 추가하면
        아이콘이 생기고 전체 화면 앱으로 쓸 수 있습니다.
      </p>
      <ul>
        <li><strong>iPhone과 iPad:</strong> Safari에서 공유를 탭한 다음 홈 화면에 추가를 탭하세요.</li>
        <li><strong>Android:</strong> Chrome에서 메뉴를 연 다음 앱 설치를 탭하세요.</li>
      </ul>
      <p>
        일반 <code>http://</code>(예: LAN 주소)에서도 iPhone과 iPad에는 앱을 추가할 수 있지만, 알림, 패스키, 마이크에는
        HTTPS가 필요하고 Android Chrome에서는 브라우저 바로가기만 추가됩니다. HTTPS를 쓰려면{' '}
        <a href="#remote">Tailscale 또는 내 도메인</a>을 사용하세요.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC는 항상 <code>127.0.0.1</code>에서 대기합니다. 그 밖의 접속 방법은 <strong>설정 › 원격 액세스</strong>에서
        고르세요.
      </p>
      <table>
        <thead><tr><th>방법</th><th>필요한 것</th><th>적합한 용도</th></tr></thead>
        <tbody>
          <tr><td>로컬 네트워크</td><td>없음</td><td>같은 Wi-Fi에 있는 휴대폰(QR 코드)</td></tr>
          <tr><td>Tailscale</td><td>각 기기의 Tailscale 앱</td><td>도메인 없이 비공개 HTTPS 접속</td></tr>
          <tr><td>내 도메인(Cloudflare Tunnel)</td><td>Cloudflare DNS를 쓰는 도메인</td><td>어느 브라우저에서나 내 주소로 접속, 포트 개방 불필요</td></tr>
          <tr><td>고급</td><td>직접 운영하는 리버스 프록시</td><td>기존 VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>로컬 네트워크</h3>
      <p>
        <strong>로컬 네트워크</strong>를 켜면 CloudCC가 LAN 주소(예: <code>http://192.168.1.42:4317</code>)에서도 대기합니다.
        휴대폰으로 QR 코드를 스캔하세요. 켜고 끄는 동안에도 localhost는 계속 작동합니다.
      </p>
      <h3>Tailscale</h3>
      <p>
        컴퓨터와 휴대폰에 <a href={TAILSCALE_DOWNLOAD}>Tailscale</a>을 설치하고, 둘 다 같은 계정으로 로그인한 다음{' '}
        <strong>Tailscale</strong>을 고르세요. CloudCC가 <code>tailscale serve</code>를 실행해 내 기기에서만 접속할 수 있는{' '}
        <code>https://my-pc.tail1234.ts.net</code> 같은 HTTPS 주소를 만들어 줍니다.
      </p>
      <h3>Cloudflare Tunnel로 내 도메인 연결(안내 제공)</h3>
      <ol>
        <li>
          <code>cloudflared</code>를 설치하세요(Linux에서는 <a href={CLOUDFLARED_LINUX}>Linux 패키지</a>를 사용하세요).
          <CloudflaredBlock />
        </li>
        <li>
          도메인의 DNS가 Cloudflare에 있어야 합니다(무료 요금제로 충분합니다). 도메인 등록처는 그대로 두고 네임서버만 바꾸면
          됩니다. 웹사이트와 이메일 레코드가 제대로 옮겨졌는지 확인하세요.
        </li>
        <li>
          CloudCC에서 <strong>내 도메인</strong>을 고르고, Cloudflare에 로그인한 뒤 도메인을 선택하고{' '}
          <code>claude.example.com</code> 같은 호스트 이름을 입력하세요.
        </li>
      </ol>
      <p>CloudCC가 터널과 DNS 레코드를 만들고, 재시작한 뒤에도 터널을 계속 실행합니다. 공유기의 포트를 열 필요가 없습니다.</p>
      <h3>고급: 직접 구성한 프록시 사용</h3>
      <p>리버스 프록시가 로컬 포트를 가리키게 하고, 그 주소를 <strong>공개 URL</strong>에 입력하세요. Caddy를 쓰는 예시입니다.</p>
      <CaddyBlock />
      <p>프록시가 WebSocket을 전달하는지 확인하세요. 채팅과 터미널에 필요합니다(Caddy와 최신 nginx는 전달합니다).</p>
      <p>
        <strong>참고:</strong> CloudCC를 인터넷에 공개하면 로그인 페이지도 공개됩니다. 강력한 비밀번호를 쓰고 패스키나 2단계
        인증을 추가하세요.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC는 로그인할 때 시작되고 멈추면 다시 시작되도록 설정할 수 있습니다. 설정 과정에서 제안하며,{' '}
        <code>cloudcc service install</code>을 실행해도 됩니다. <strong>현재 사용자 전용</strong>으로 설치되므로 관리자 비밀번호를
        묻지 않습니다.
      </p>
      <table>
        <thead><tr><th>시스템</th><th>시작 방식</th><th>절전 방지 수단</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>로그온 시 실행되는 작업 스케줄러 작업 <code>CloudCC</code>(숨겨진 창)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd 사용자 유닛 <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        <code>npx</code>로 CloudCC를 시작했다면, 서비스를 설치할 때 먼저 CloudCC를 전역으로 설치하므로 서비스가 npm의 임시 캐시에
        의존하지 않습니다. 절전 방지는 설정에서 끌 수 있습니다.
      </p>
      <h3>재시작한 후</h3>
      <p>
        CloudCC(또는 컴퓨터)를 재시작하면 그 안에서 실행 중이던 채팅과 터미널이 닫힙니다. 턴 도중이던 채팅에는 Claude가 멈춘
        이유와 <strong>계속</strong> 버튼이 표시되고, 재시작으로 닫힌 채팅에 메시지를 보내면 실패하지 않고 세션을 이어 갑니다.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>명령</th><th>하는 일</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>CloudCC를 시작합니다(<code>cloudcc start</code>와 같음). 해당 포트에서 이미 실행 중이면 열기만 합니다.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>포트(기본값 4317)와 주소(기본값 <code>127.0.0.1</code>, 로컬 네트워크 접속이 켜져 있으면 <code>0.0.0.0</code>)를 지정해 시작합니다. 원하면 브라우저를 열지 않을 수 있습니다.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>한 번만 쓸 수 있는 설정 링크를 출력하고 엽니다.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>CloudCC가 실행 중인지 보여 줍니다.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>백그라운드 서비스를 설치하고 시작합니다.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>백그라운드 서비스를 제거합니다.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>서비스 상태를 보여 줍니다.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>백그라운드 서비스를 시작합니다.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>서비스를 중지합니다(다음 로그인 때 다시 시작됩니다).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>새 비밀번호를 설정합니다. 2단계 인증도 꺼지고 모든 기기에서 로그아웃됩니다.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>명령의 도움말을 보여 줍니다.</td></tr>
        </tbody>
      </table>
      <h3>전역 옵션</h3>
      <table>
        <thead><tr><th>옵션</th><th>하는 일</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>메시지 언어: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>버전을 출력합니다.</td></tr>
          <tr><td><code>-h, --help</code></td><td>도움말을 보여 줍니다.</td></tr>
        </tbody>
      </table>
      <p>
        <code>--lang</code>이 없으면 CLI는 <code>CLOUDCC_LANG</code>, <code>LC_ALL</code>, <code>LC_MESSAGES</code>,{' '}
        <code>LANG</code>, 시스템 로캘 순서로 사용합니다.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC는 자체 데이터를 <code>~/.cloudcc</code>(또는 <code>CLOUDCC_HOME</code>)에 저장합니다.</p>
      <table>
        <thead><tr><th>경로</th><th>내용</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>계정(Argon2 해시), 패스키, 기기 세션, 프로필, 저장된 프로젝트, 원격 액세스 설정. 나만 읽을 수 있습니다.</td></tr>
          <tr><td><code>meta.json</code></td><td>고정 항목, 이름을 바꾼 세션, 프로젝트 재정의.</td></tr>
          <tr><td><code>notifications.json</code></td><td>알림 설정, Web Push 구독, VAPID 키.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>재시작으로 턴 도중에 끊긴 채팅.</td></tr>
          <tr><td><code>icons/</code></td><td>캐시된 Plugin 및 커넥터 아이콘.</td></tr>
          <tr><td><code>desktop-token</code></td><td>데스크톱 앱이 트레이 상태를 읽는 데 쓰는 토큰.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>백그라운드 서비스의 출력.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC는 Claude Code의 세션 파일을 <strong>읽기만</strong> 하고 절대 수정하지 않습니다. 고정 항목과 이름은{' '}
        <code>meta.json</code>에 저장됩니다.
      </p>
      <h3>환경 변수</h3>
      <table>
        <thead><tr><th>변수</th><th>기본값</th><th>의미</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>CloudCC가 데이터를 저장하는 위치.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>홈 폴더</td><td><code>.claude*</code> 프로필을 찾는 폴더.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>시스템 로캘</td><td>CLI 언어.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Agent SDK에 포함된 것</td><td>Plugin 명령에 쓰는 Claude Code 바이너리 경로.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>설정 안 됨</td><td>이번 실행에서 백그라운드 서비스의 설치, 시작, 중지를 거부합니다.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>설정 안 됨</td><td>서버 오류, 알림 오류, Claude의 stderr를 출력합니다.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC에 로그인한 사람은 내 컴퓨터의 터미널을 쓸 수 있습니다. CloudCC는 이 점을 염두에 두고 만들어졌습니다.</p>
      <ul>
        <li><strong>기본값은 localhost 전용.</strong> 로컬 네트워크와 원격 액세스는 직접 켜야 합니다.</li>
        <li><strong>한 번만 쓸 수 있는 설정 링크:</strong> 내 터미널을 볼 수 있는 사람만 계정을 만들 수 있습니다.</li>
        <li><strong>비밀번호:</strong> 문자, 숫자, 기호를 포함한 6자 이상이며, 흔한 비밀번호와 사용자 이름에 대해 검사하고 Argon2id로 해시합니다.</li>
        <li><strong>패스키</strong>(WebAuthn)와 모든 TOTP 앱으로 쓸 수 있는 <strong>2단계 인증</strong>, 그리고 한 번만 쓸 수 있는 복구 코드.</li>
        <li><strong>잠금:</strong> 로그인에 5번 실패하면(비밀번호 또는 패스키) 15분 동안 로그인이 잠깁니다.</li>
        <li><strong>기기 세션:</strong> 30일 동안 유지되는 HttpOnly, SameSite 쿠키로, 설정에 목록이 표시되고 하나씩 해제할 수 있습니다. 비밀번호를 바꾸면 다른 모든 기기에서 로그아웃됩니다.</li>
        <li><strong>교차 사이트 보호:</strong> 상태를 바꾸는 요청과 WebSocket은 반드시 CloudCC 페이지 자체에서 와야 합니다.</li>
        <li><strong>파일은 프로젝트 안에서만:</strong> 파일 관리자는 프로젝트 밖의 경로를 거부합니다(심볼릭 링크 포함).</li>
        <li><strong>코드는 내가 허락할 때만 실행:</strong> Plugin을 설치하거나 stdio MCP 서버를 추가하기 전에 먼저 확인을 요청합니다.</li>
        <li><strong>Claude의 권한은 그대로 적용:</strong> 모드와 <code>settings.json</code>의 규칙은 CLI에서처럼 작동하며, 승인 요청이 브라우저에 표시될 뿐입니다.</li>
      </ul>
      <p>취약점을 발견했다면 <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>를 확인하세요.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>브라우저가 열리지 않아요</h3>
      <p>터미널에 출력된 링크를 복사하세요. 잃어버렸다면 <code>cloudcc setup</code>을 실행하세요.</p>
      <h3>포트 4317이 이미 사용 중이에요</h3>
      <p>
        <code>cloudcc start --port 4318</code>을 실행하세요. CloudCC 자체가 이미 실행 중이라면(예: 서비스로){' '}
        <code>cloudcc</code>는 그것을 열기만 합니다. <code>cloudcc service status</code>로 무엇이 설치되어 실행 중인지 볼 수
        있습니다.
      </p>
      <h3>비밀번호를 잊었거나 휴대폰을 잃어버렸어요</h3>
      <p>컴퓨터에서 <code>cloudcc reset-password</code>를 실행하세요. 2단계 인증도 꺼지고 모든 기기에서 로그아웃됩니다.</p>
      <h3>채팅에 &quot;Claude에 로그인하지 않음&quot; 같은 인증 오류가 나와요</h3>
      <p>
        CloudCC는 기존 Claude Code 로그인을 사용합니다. 터미널에서 <code>claude</code>를 실행해 로그인하세요(또는{' '}
        <code>/login</code>). 두 번째 프로필이라면 <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code>를 한 번 실행하고 거기서
        로그인하세요.
      </p>
      <h3>휴대폰에서 LAN 주소에 접속할 수 없어요</h3>
      <p>설정에서 로컬 네트워크를 켜고, 두 기기가 같은 Wi-Fi에 있는지 확인한 다음, 방화벽에서 Node.js(또는 CloudCC 앱)를 허용하세요.</p>
      <h3>휴대폰에 알림이 오지 않아요</h3>
      <p>Web Push에는 HTTPS(Tailscale 또는 내 도메인)가 필요합니다. iPhone과 iPad에서는 홈 화면에 추가한 앱에서만 작동합니다. 설정 › 알림에서 테스트 알림을 보내 보세요.</p>
      <h3>마이크가 차단되어 있어요</h3>
      <p>브라우저는 <code>https://</code> 주소나 <code>localhost</code>에서만 마이크를 허용합니다. Tailscale이나 내 도메인을 사용하거나, 컴퓨터에서 직접 CloudCC를 여세요.</p>
      <h3>macOS에서 터미널이 열리지 않아요</h3>
      <p><code>npm i -g cloudcc</code>로 다시 설치하세요. CloudCC는 시작할 때 터미널 도우미의 권한을 복구합니다.</p>
      <h3>Linux에서 재부팅 후 서비스가 시작되지 않아요</h3>
      <p>lingering을 켜면 열린 세션 없이도 사용자 서비스가 계속 실행됩니다. <code>loginctl enable-linger $USER</code>를 실행하세요(비밀번호를 한 번 물을 수 있습니다).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Anthropic의 공식 제품인가요?</h3>
      <p>
        아니요. CloudCC는 커뮤니티 프로젝트이며 Anthropic과 제휴 관계가 없습니다. 공식 Claude Agent SDK와 내 Claude Code
        로그인을 사용합니다.
      </p>
      <h3>비용이 드나요?</h3>
      <p>CloudCC는 무료 오픈 소스입니다. Claude 사용량은 평소처럼 내 Claude 요금제나 API 키로 청구됩니다.</p>
      <h3>내 코드가 CloudCC 서버를 거치나요?</h3>
      <p>
        아니요. CloudCC는 내 컴퓨터에서 실행됩니다. 밖으로 나가는 것은 Claude Code가 원래 Anthropic에 보내는 것뿐입니다.
        Cloudflare나 Tailscale을 쓰면 트래픽은 그들 네트워크에 있는 내 계정을 암호화된 상태로 거치며, 중간에 CloudCC 서비스는
        없습니다.
      </p>
      <h3>Claude 계정을 여러 개 쓸 수 있나요?</h3>
      <p>네. <code>~/.claude*</code> 폴더마다 프로필이 되고, 새 세션은 선택한 프로필로 실행되며, 사용량 페이지에 각 요금제의 한도가 표시됩니다.</p>
      <h3>데스크톱 앱이 꼭 필요한가요?</h3>
      <p>아니요. <code>npx cloudcc</code>로도 브라우저에서 같은 CloudCC를 쓸 수 있습니다. 앱은 창, 트레이 아이콘, 네이티브 알림을 더해 주고 Node.js 없이 설치됩니다.</p>
      <h3>버그는 어디에 신고하나요?</h3>
      <p><a href={`${GITHUB}/issues`}>GitHub</a>에 이슈를 등록하세요.</p>
    </>
  ),
};

export default docs;
