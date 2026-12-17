import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: '설치',
  desktop: '데스크톱 앱',
  'first-run': '처음 실행하기',
  onboarding: '초기 설정',
  using: 'CloudCC 사용하기',
  remote: '원격 접속',
  service: '백그라운드 서비스',
  cli: 'CLI 레퍼런스',
  security: '보안 모델',
  troubleshooting: '문제 해결',
  faq: '자주 묻는 질문',
};

const docs: DocsContent = {
  meta: {
    title: '문서',
    description: 'CloudCC를 설치하고 설정하는 방법, 어디서든 접속하는 방법, macOS, Windows, Linux에서 백그라운드 서비스로 실행하는 방법을 안내합니다.',
  },
  eyebrow: '문서',
  title: 'CloudCC 문서',
  onThisPage: '이 페이지의 내용',
  backHome: '홈으로 돌아가기',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC는 내 컴퓨터에서 실행되는 작은 서버로, Claude Code를 위한 완전한 웹 인터페이스를 제공합니다. 프로젝트, 채팅,
        실행 중인 세션, 실제 셸, 파일, Git까지. 휴대폰, 노트북 또는 내 도메인에서 열 수 있습니다.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        같은 컴퓨터에 <strong>Claude Code가 설치되어 있고 로그인되어 있어야</strong> 합니다(터미널에서 <code>claude</code>를 한 번
        실행하세요). 다음 중 하나를 고르세요.
      </p>
      <h3>npx (추천)</h3>
      <NpxBlock />
      <p>Node.js 22 이상이 필요합니다. 전역으로 아무것도 설치하지 않고 최신 버전을 실행합니다.</p>
      <h3>macOS / Linux 스크립트</h3>
      <CurlBlock />
      <p>Node.js 22 이상이 있는지 확인하고, npm으로 <code>cloudcc</code> 패키지를 전역 설치한 다음 실행합니다.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Node.js가 없으면 winget으로 설치한 다음 CloudCC를 설치합니다. CloudCC 자체에는 관리자 권한이 필요 없습니다.</p>
      <h3>전역 설치</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC는 macOS, Windows, Linux용 앱으로도 제공됩니다. 백그라운드 서비스 위에서 동작하는 네이티브 창과 트레이 아이콘입니다. <a href="/ko/download/">다운로드 페이지</a>에서 받으세요.
      </p>
      <ul>
        <li><strong>아직 CloudCC가 없다면:</strong> 앱이 내장된 CloudCC로 백그라운드 서비스를 설치한 뒤 자체 창에서 설정을 엽니다. Node.js가 필요 없습니다.</li>
        <li><strong>npm으로 CloudCC를 이미 설치했다면:</strong> 앱이 실행 중인 서비스를 찾아 연결합니다.</li>
        <li><strong>창을 닫아도</strong> CloudCC는 트레이(macOS에서는 메뉴 막대)에 남아 있어 휴대폰에서 계속 컴퓨터에 접속할 수 있습니다.</li>
      </ul>
      <h3>처음 실행하기</h3>
      <p>앱이 아직 서명되지 않아서, 처음 열 때 시스템이 한 번 확인합니다.</p>
      <ul>
        <li><strong>macOS:</strong> 응용 프로그램에서 CloudCC를 오른쪽 클릭 › 열기를 선택한 뒤 다시 열기를 누르세요. 또는 한 번 연 다음 시스템 설정 › 개인정보 보호 및 보안 › 그래도 열기를 누르세요.</li>
        <li><strong>Windows:</strong> SmartScreen에 &quot;Windows의 PC 보호&quot;가 나오면 추가 정보 › 실행을 누르세요.</li>
        <li><strong>Linux:</strong> AppImage에 실행 권한을 주고(<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) 실행하거나, deb를 설치하세요(<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        서버가 준비되면 CloudCC가 <code>http://localhost:4317/setup?token=…</code> 주소로 <strong>브라우저를 알아서 엽니다</strong>.
        토큰은 터미널에 출력되며 한 번만 사용할 수 있습니다. 같은 네트워크의 다른 사람이 나보다 먼저 설정을 가로챌 수 없습니다.
      </p>
      <p>
        화면이 없는 컴퓨터(예: SSH 접속)에서는 브라우저를 열 수 없으므로 설정 링크만 출력됩니다. SSH 터널을 통해 다른 기기에서
        여세요: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>계정</strong>: 사용자 이름과 비밀번호(12자 이상, 흔하거나 유출된 비밀번호는 불가, 사용자 이름과 달라야 함). Argon2 해시로 저장됩니다.</li>
        <li><strong>2단계 인증</strong>(선택): 6자리 코드를 쓰는 인증 앱. 건너뛰고 나중에 설정에서 켤 수 있습니다.</li>
        <li><strong>Claude 프로필</strong>: 세션이 있는 <code>~/.claude*</code> 폴더 하나가 계정 하나입니다. 표시할 프로필을 고르고 이름을 붙이세요. 프로필이 하나뿐이면 프로필 전환기는 숨겨집니다.</li>
        <li><strong>Git 계정</strong>: CloudCC가 로컬 Git 사용자 정보와 GitHub/GitLab CLI 로그인(<code>gh</code>, <code>glab</code>)을 읽습니다.</li>
        <li><strong>항상 켜져 있음</strong>: 컴퓨터와 함께 시작하고, Claude가 작업하는 동안 절전 모드로 들어가지 않게 하며, 원격 접속 방법을 고릅니다. 운영체제를 컴퓨터에서 직접 감지하므로 알맞은 서비스가 설치됩니다.</li>
        <li><strong>완료</strong>: QR 코드를 스캔하면 휴대폰에서 CloudCC가 열립니다.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>프로젝트</strong>는 코드처럼 보이는 폴더입니다(<code>.git</code> 폴더, <code>package.json</code>, <code>CLAUDE.md</code> 등). 채팅, 파일, 소스 관리를 사용할 수 있습니다.</li>
        <li><strong>채팅</strong>은 그 밖의 위치(홈, 다운로드, 임시 폴더)에서 시작한 세션입니다.</li>
        <li><strong>실행 중</strong>에는 CloudCC에서 시작한 세션과 같은 컴퓨터의 터미널이나 IDE에서 실행 중인 세션이 표시됩니다.</li>
        <li><strong>보관</strong>하면 세션이 기본 목록에서 숨겨집니다. 원본 <code>.jsonl</code> 파일은 절대 변경되지 않습니다.</li>
        <li>세션 안에서는 <strong>채팅</strong>(모델, 추론 강도, 권한 모드, 첨부 파일, 슬래시 명령어, 승인), <strong>셸</strong>(실제 터미널), <strong>파일</strong>, <strong>Git</strong> 사이를 오갈 수 있습니다.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>CloudCC는 기본적으로 <code>127.0.0.1:4317</code>에서 수신합니다. 외부에서 접속할 방법을 하나 고르세요.</p>
      <table>
        <thead><tr><th>방법</th><th>필요한 것</th><th>적합한 경우</th></tr></thead>
        <tbody>
          <tr><td>로컬 네트워크</td><td>없음</td><td>같은 Wi-Fi에 있는 휴대폰</td></tr>
          <tr><td>Tailscale</td><td>각 기기에 Tailscale 앱</td><td>도메인 없이 비공개 접속</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Cloudflare DNS를 쓰는 도메인</td><td>어느 브라우저에서나 쓰는 나만의 주소</td></tr>
          <tr><td>고급</td><td>직접 운영하는 리버스 프록시</td><td>기존 VPS, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (안내 포함)</h3>
      <ol>
        <li><code>cloudflared</code>를 설치합니다(<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> 또는 Linux 패키지 관리자).</li>
        <li>설정 › 원격 접속에서 <strong>내 도메인</strong>을 고르고 Cloudflare에 로그인합니다. 도메인을 선택합니다.</li>
        <li>원하는 주소를 입력합니다(예: <code>claude.yourdomain.com</code>). CloudCC가 터널과 DNS 레코드를 만들고 터널을 시작합니다.</li>
      </ol>
      <p>
        <strong>네임서버:</strong> Cloudflare 무료 플랜을 쓰려면 도메인의 DNS가 Cloudflare에 있어야 합니다. 도메인은 지금 등록된 곳
        (Hostinger, GoDaddy 등)에 그대로 두고 네임서버만 바꾸면 됩니다. Cloudflare가 기존 DNS 레코드를 가져오지만, 웹사이트와
        이메일 레코드가 제대로 옮겨졌는지 확인하세요.
      </p>
      <h3>Tailscale</h3>
      <p>
        컴퓨터와 휴대폰에 Tailscale을 설치하고 같은 계정으로 로그인하세요. 설정 › 원격 접속에서 <strong>Tailscale</strong>을
        고르면 CloudCC가 <code>tailscale serve</code>를 실행하고 <code>my-pc.tail1234.ts.net</code> 같은 HTTPS 주소를 제공합니다.
      </p>
      <h3>고급: 직접 운영하는 프록시</h3>
      <p>원하는 리버스 프록시를 로컬 포트로 연결하고 공개 주소를 <strong>공개 URL</strong>에 붙여 넣으세요. Caddy의 경우:</p>
      <CaddyBlock />
      <p>프록시가 WebSocket을 전달하는지 확인하세요(Caddy와 최신 nginx는 지원합니다).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC는 현재 사용자에게만 설치되므로 관리자 비밀번호를 묻지 않습니다.</p>
      <table>
        <thead><tr><th>운영체제</th><th>시작 방법</th><th>절전 방지</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td><code>{MAC_AGENT}</code>의 LaunchAgent</td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>로그온할 때 실행되는 Task Scheduler 작업 <code>CloudCC</code></td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd 사용자 유닛 <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>명령어</th><th>하는 일</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>서버를 시작합니다(기본 명령어).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>새 일회용 설정 링크를 출력합니다.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>백그라운드 서비스를 관리합니다.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>터미널에서 새 비밀번호를 설정합니다.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>버전을 출력합니다.</td></tr>
        </tbody>
      </table>
      <p>데이터는 <code>~/.cloudcc</code>에 저장됩니다(설정, 세션 인덱스, 로그).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>로그인한 사람은 누구나 내 컴퓨터에서 명령을 실행할 수 있습니다. 비밀번호를 SSH 키처럼 다루세요.</li>
        <li>기본적으로 localhost에서만 접속됩니다. LAN과 터널은 명시적으로 켜야 합니다.</li>
        <li>비밀번호는 Argon2로 해시됩니다. 로그인에 5번 실패하면 15분 동안 잠깁니다.</li>
        <li>선택 사항인 TOTP 2단계 인증과, 원격으로 로그아웃할 수 있는 기기별 세션을 제공합니다.</li>
        <li>파일 관리자는 알려진 프로젝트의 폴더만 엽니다.</li>
        <li>Claude Code의 권한 모드와 <code>settings.json</code> 규칙은 그대로 적용되며, 승인 요청은 브라우저에 표시됩니다.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>&quot;Claude Code is not signed in&quot; 메시지가 나옵니다</h3>
      <p>같은 컴퓨터의 터미널에서 <code>claude</code>를 실행해 로그인한 다음 CloudCC를 새로고침하세요.</p>
      <h3>포트 4317이 이미 사용 중입니다</h3>
      <p>다른 포트로 시작하세요: <code>cloudcc start --port 4400</code>.</p>
      <h3>휴대폰에서 LAN 주소로 접속할 수 없습니다</h3>
      <p>설정에서 로컬 네트워크를 켜고, 두 기기가 같은 Wi-Fi에 있는지 확인한 뒤 방화벽에서 Node.js를 허용하세요.</p>
      <h3>macOS에서 셸이 열리지 않습니다</h3>
      <p><code>npm i -g cloudcc</code>로 다시 설치하세요. CloudCC가 시작할 때 터미널 도우미의 권한을 복구합니다.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Anthropic의 공식 제품인가요?</h3>
      <p>아니요. CloudCC는 커뮤니티 프로젝트이며 Anthropic과 관련이 없습니다.</p>
      <h3>내 코드가 컴퓨터 밖으로 나가나요?</h3>
      <p>Claude Code가 원래 Anthropic에 보내는 것만 나갑니다. CloudCC는 로컬에서 실행되며, 터널을 쓰면 트래픽은 내 Cloudflare 또는 Tailscale 계정을 거칩니다.</p>
      <h3>Claude 계정 여러 개와 함께 쓸 수 있나요?</h3>
      <p>네. <code>~/.claude*</code> 폴더 각각이 하나의 프로필이며, 새 세션은 선택한 프로필로 실행됩니다.</p>
      <h3>버그는 어디에 제보하나요?</h3>
      <p>
        <a href={GITHUB}>GitHub</a>에 이슈를 등록해 주세요.
      </p>
    </>
  ),
};

export default docs;
