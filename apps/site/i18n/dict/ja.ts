import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · Claude Code のための、あなた専用のクラウド',
    description:
      '自分のコンピューターで動く、Claude Code 向けのオープンソース Web UI。プロジェクト、チャット、実行中のセッション、シェル、ファイル、Git をスマホやノート PC、独自ドメインから開けます。コマンドはひとつ：npx cloudcc。',
    keywords: ['Claude Code', 'Claude Code Web UI', 'Claude Code スマホ', 'Claude Code リモート', 'セルフホスト', 'AI コーディングエージェント', 'ターミナル', 'cloudcc'],
  },
  nav: {
    features: '機能',
    how: '使い方',
    remote: 'リモートアクセス',
    docs: 'ドキュメント',
    star: 'GitHub でスター',
    openMenu: 'メニューを開く',
    closeMenu: 'メニューを閉じる',
    main: 'メイン',
    mobile: 'モバイル',
    language: '言語',
  },
  install: {
    label: 'インストール方法',
    npxHint: 'Node.js 22 以降が必要です。準備ができるとブラウザが開きます。',
    curlHint: 'Node.js を確認してから、CloudCC をインストールして起動します。',
    psHint: 'PowerShell 用。管理者権限は不要です。',
    copy: 'コピー',
    copied: 'コピーしました',
    copyCommand: 'コマンドをコピー',
  },
  hero: {
    badge: 'オープンソース · Claude Code 用 · macOS、Windows、Linux',
    title1: 'Claude Code のための',
    title2: 'あなた専用のクラウド。',
    lead: 'あなたのコンピューターで動きます。プロジェクト、チャット、実行中のセッションを、スマホやノート PC、独自ドメインから開けます。',
    docs: 'ドキュメントを読む',
  },
  mock: {
    projects: 'プロジェクト',
    running: '実行中',
    task: 'チェックアウトのクーポンコード',
    user: 'チェックアウトにクーポンコードを追加して。今はパーセント割引だけでいいです。',
    claude: 'すべての明細に割引を適用して、テストを実行します。',
    passed: '8 件成功',
    composer: 'Claude に質問… / でコマンド、@ でファイル',
  },
  features: {
    eyebrow: '機能',
    title: 'Claude Code でできることを、すべてブラウザで。',
    chat: ['フル機能のチャット', 'モデル、推論の強さ、Auto・Plan・Accept edits・Manual の各モード。添付ファイル、スラッシュコマンド、トークン使用量。'],
    shell: ['本物のシェル', '本物のターミナルで動く Claude CLI。タブと、スマホのキーボード用のキー列付き。'],
    projects: ['プロジェクトとチャット', 'すべての .claude フォルダを読み込み、プロジェクトと単発のチャットを自動で分けます。'],
    files: ['ファイルマネージャー', 'どのプロジェクトでも、ファイルの閲覧、編集、アップロード、ダウンロードができます。'],
    git: ['ソース管理', 'GitHub や GitLab のアカウントで、差分、コミット、ブランチ、push、pull。'],
    phone: ['スマホのために設計', 'アプリとしてインストールできるので、ソファからでもワンタップでコマンドを承認できます。'],
  },
  how: {
    eyebrow: '使い方',
    title: 'コマンドひとつ。あとは意識しなくていい。',
    run: {
      title: '1. 実行する',
      body: 'Claude のフォルダを見つけて、セットアップページを自動でブラウザに開きます。',
      found: 'プロファイル 2 個 · プロジェクト 34 個',
      listening: 'localhost:4317 で起動中',
      opening: 'ブラウザを開いています…',
    },
    setup: {
      title: '2. ブラウザで設定する',
      body: '短いウィザードで、アカウント、Claude のプロファイル、Git、リモートアクセスを設定します。',
      account: 'アカウントとパスワード',
      github: 'GitHub 連携済み',
      twoFactor: '2 要素認証 (任意)',
    },
    always: {
      title: '3. 常に起動',
      body: 'macOS、Windows、Linux のネイティブなバックグラウンドサービスとして登録されます。',
      login: 'ログイン時に起動',
    },
  },
  remote: {
    eyebrow: 'リモートアクセス',
    title: 'ポートは開けずに、独自ドメインで。',
    lead: 'コンピューターへのつなぎ方を選ぶだけ。トンネル、証明書、ログインは CloudCC が処理します。',
    lan: ['ローカルネットワーク', '同じ Wi-Fi で QR コードを読み取るだけ'],
    tailscale: ['Tailscale', 'デバイス用のプライベートネットワーク。ドメインは不要'],
    domain: ['独自ドメイン', 'あなたのドメインで Cloudflare Tunnel。HTTPS は自動'],
    proxy: ['上級者向け：自前のプロキシ', 'Caddy、nginx、VPS など。ローカルのポートに向けるだけ'],
    free: '無料',
    recommended: 'おすすめ',
    manual: '手動',
  },
  cta: {
    title: '30 秒で使い始められます。',
    docs: 'ドキュメントを読む',
  },
  footer: {
    legal: '© 2026 CloudCC · MIT ライセンス · コミュニティプロジェクトであり、Anthropic とは提携していません。',
    docs: 'ドキュメント',
    changelog: '更新履歴',
  },
};

export default dict;
