import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · Claude Code를 위한 나만의 클라우드',
    description:
      '내 컴퓨터에서 실행되는 Claude Code용 오픈 소스 웹 UI. 프로젝트, 채팅, 실행 중인 세션, 셸, 파일, Git을 휴대폰, 노트북 또는 내 도메인에서 열 수 있습니다. 명령어 하나면 됩니다: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code 웹 UI', 'Claude Code 모바일', '원격 Claude Code', '셀프 호스팅', 'AI 코딩 에이전트', '터미널', 'cloudcc'],
  },
  nav: {
    features: '기능',
    how: '작동 방식',
    remote: '원격 접속',
    docs: '문서',
    star: 'GitHub에서 별 주기',
    openMenu: '메뉴 열기',
    closeMenu: '메뉴 닫기',
    main: '메인',
    mobile: '모바일',
    language: '언어',
  },
  install: {
    label: '설치 방법',
    npxHint: 'Node.js 22 이상이 필요합니다. 준비되면 브라우저가 열립니다.',
    curlHint: 'Node.js를 확인한 다음 CloudCC를 설치하고 실행합니다.',
    psHint: 'PowerShell용. 관리자 권한이 필요 없습니다.',
    copy: '복사',
    copied: '복사됨',
    copyCommand: '명령어 복사',
  },
  hero: {
    badge: '오픈 소스 · Claude Code용 · macOS, Windows, Linux',
    title1: 'Claude Code를 위한',
    title2: '나만의 클라우드.',
    lead: '내 컴퓨터에서 실행됩니다. 프로젝트, 채팅, 실행 중인 세션을 휴대폰, 노트북 또는 내 도메인에서 여세요.',
    docs: '문서 읽기',
  },
  mock: {
    projects: '프로젝트',
    running: '실행 중',
    task: '결제 화면 쿠폰 코드',
    user: '결제 화면에 쿠폰 코드를 추가해 줘. 지금은 퍼센트 할인만 지원하면 돼.',
    claude: '모든 품목에 할인을 적용하고 테스트를 실행할게요.',
    passed: '8개 통과',
    composer: 'Claude에게 물어보기… / 명령어, @ 파일',
  },
  features: {
    eyebrow: '기능',
    title: 'Claude Code의 모든 기능을 이제 브라우저에서.',
    chat: ['완전한 채팅', '모델, 추론 강도, Auto·Plan·Accept edits·Manual 모드. 첨부 파일, 슬래시 명령어, 토큰 사용량까지.'],
    shell: ['진짜 셸', '실제 터미널에서 돌아가는 Claude CLI. 탭과 휴대폰 키보드용 키 줄을 제공합니다.'],
    projects: ['프로젝트와 채팅', '모든 .claude 폴더를 읽고 프로젝트와 개별 채팅을 자동으로 구분합니다.'],
    files: ['파일 관리자', '어느 프로젝트에서든 파일을 탐색, 편집, 업로드, 다운로드할 수 있습니다.'],
    git: ['소스 관리', 'GitHub 또는 GitLab 계정으로 diff, 커밋, 브랜치, push, pull.'],
    phone: ['휴대폰에 맞춘 설계', '앱으로 설치할 수 있어서 소파에서도 탭 한 번으로 명령을 승인할 수 있습니다.'],
  },
  how: {
    eyebrow: '작동 방식',
    title: '명령어 하나. 그다음엔 신경 쓸 필요 없습니다.',
    run: {
      title: '1. 실행하기',
      body: 'Claude 폴더를 찾아서 브라우저에 설정 페이지를 알아서 엽니다.',
      found: '프로필 2개 · 프로젝트 34개',
      listening: 'localhost:4317에서 실행 중',
      opening: '브라우저를 여는 중…',
    },
    setup: {
      title: '2. 브라우저에서 설정하기',
      body: '짧은 마법사로 계정, Claude 프로필, Git, 원격 접속을 설정합니다.',
      account: '계정과 비밀번호',
      github: 'GitHub 연결됨',
      twoFactor: '2단계 인증 (선택)',
    },
    always: {
      title: '3. 항상 켜져 있음',
      body: 'macOS, Windows, Linux에서 네이티브 백그라운드 서비스로 등록됩니다.',
      login: '로그인할 때 시작',
    },
  },
  remote: {
    eyebrow: '원격 접속',
    title: '포트를 열 필요 없이, 내 도메인으로.',
    lead: '컴퓨터에 접속할 방법만 고르세요. 터널, 인증서, 로그인은 CloudCC가 처리합니다.',
    lan: ['로컬 네트워크', '같은 Wi-Fi에서 QR 코드 스캔'],
    tailscale: ['Tailscale', '내 기기들을 위한 사설 네트워크, 도메인 불필요'],
    domain: ['내 도메인', '내 도메인으로 Cloudflare Tunnel, HTTPS 자동 적용'],
    proxy: ['고급: 직접 운영하는 프록시', 'Caddy, nginx, VPS… 로컬 포트로 연결하세요'],
    free: '무료',
    recommended: '추천',
    manual: '수동',
  },
  cta: {
    title: '30초면 시작할 수 있습니다.',
    docs: '문서 읽기',
  },
  footer: {
    legal: '© 2026 CloudCC · MIT 라이선스 · 커뮤니티 프로젝트이며 Anthropic과 관련이 없습니다.',
    docs: '문서',
    changelog: '변경 내역',
  },
};

export default dict;
