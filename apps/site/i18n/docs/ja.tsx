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
  start: 'はじめに',
  use: 'CloudCC の使い方',
  anywhere: 'アプリとアクセス',
  reference: 'リファレンス',
};

const toc: DocsContent['toc'] = {
  install: 'インストール',
  'first-run': '初回起動',
  'sign-in': 'サインイン',
  home: 'プロジェクトとチャット',
  chat: 'チャット',
  terminal: 'ターミナル',
  files: 'ファイル',
  git: 'Git',
  plugins: 'Plugin、Skill、コネクタ',
  'chrome-artifacts': 'Claude in Chrome とアーティファクト',
  accounts: 'アカウントと使用量',
  notifications: '通知',
  settings: '設定と言語',
  desktop: 'デスクトップアプリ',
  phone: 'スマートフォンで使う',
  remote: 'リモートアクセス',
  service: 'バックグラウンドサービス',
  cli: 'CLI リファレンス',
  config: '設定ファイルとデータ',
  security: 'セキュリティ',
  troubleshooting: 'トラブルシューティング',
  faq: 'よくある質問',
};

const docs: DocsContent = {
  meta: {
    title: 'ドキュメント',
    description:
      'CloudCC のインストールと設定、チャット、ターミナル、ファイル、Git の使い方、スマートフォンや独自ドメインからのアクセス、macOS、Windows、Linux でバックグラウンドサービスとして動かす方法。',
  },
  eyebrow: 'ドキュメント',
  title: 'CloudCC ドキュメント',
  onThisPage: 'このページの内容',
  backHome: 'ホームに戻る',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC は、Claude Code と同じあなたのコンピューターで動く小さなサーバーです。手元のすべての Claude Code フォルダ（
        <code>~/.claude</code>、<code>~/.claude-work</code>…）を読み込み、セッションをプロジェクトとチャットに整理して、チャット、ターミナル、ファイル、Git
        を備えた本格的な Web アプリを提供します。ブラウザ、デスクトップアプリ、スマートフォンから開けます。コードと会話はあなたのコンピューターに残ります。CloudCC
        のアカウントはなく、間に CloudCC のサーバーも入りません。
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        CloudCC を動かすコンピューターには、<a href={CLAUDE_CODE_DOCS}>Claude Code</a> が
        <strong>インストールされ、ログイン済み</strong>である必要があります（ターミナルで一度 <code>claude</code>
        を実行してください）。そのうえで、次のいずれかの方法で CloudCC をインストールします。
      </p>
      <h3>デスクトップアプリ（おすすめ）</h3>
      <p>
        <a href="/ja/download/">ダウンロードページ</a>から macOS、Windows、Linux 用のアプリを入手してください。CloudCC
        本体を含め必要なものはすべてアプリがインストールするので、Node.js は不要です。詳しくは
        <a href="#desktop">デスクトップアプリ</a>を参照してください。
      </p>
      <h3>ターミナルから npx で</h3>
      <NpxBlock />
      <p>
        Node.js 22 以降が必要です。CloudCC が起動し、Claude フォルダを見つけて、ブラウザでセットアップページを開きます。グローバルにインストールする場合は次のとおりです。
      </p>
      <GlobalInstallBlock />
      <h3>インストールスクリプト</h3>
      <p>macOS と Linux：Node.js 22 以降があるか確認し、npm で CloudCC をインストールしてから起動します。</p>
      <CurlBlock />
      <p>Windows（PowerShell）：Node.js がなければ winget でインストールし、続けて CloudCC をインストールします。CloudCC 自体に管理者権限は不要です。</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>初回起動時には<strong>一度だけ使えるセットアップリンク</strong>が表示され、ブラウザで開きます。</p>
      <FirstRunBlock />
      <p>
        リンクのトークンがあるので、同じネットワークの誰かがあなたより先に CloudCC を乗っ取ることはできません。リンクをなくした場合は
        <code>cloudcc setup</code> を実行してください。画面のないコンピューター（SSH 接続先など）では、SSH
        トンネル経由で別のデバイスからリンクを開きます。
      </p>
      <SshTunnelBlock />
      <p>セットアップは 2 分ほどで終わります。</p>
      <ol>
        <li>
          <strong>アカウント。</strong>ユーザー名と、英字、数字、記号を含む 6
          文字以上のパスワードを決めます。よく使われるパスワードやユーザー名と同じものは使えません。パスワードは Argon2id ハッシュとして保存されます。
        </li>
        <li>
          <strong>セキュリティ</strong>（任意）。パスキー（Face ID、Touch ID、Windows Hello、セキュリティキー）や、1Password、Google
          Authenticator、Authy などの認証アプリによる二要素認証コードを追加できます。二要素認証では使い捨てのリカバリーコードが発行されるので、安全な場所に保存してください。あとから設定で追加することもできます。
        </li>
        <li>
          <strong>Claude プロファイル。</strong>セッションを含む <code>.claude*</code> フォルダ 1 つが Claude アカウント 1
          つです。表示するものを選び、名前を付け、デフォルトを決めます。プロファイルが 1 つだけなら、プロファイルの切り替えは表示されません。
        </li>
        <li>
          <strong>Git アカウント。</strong>CloudCC が見つけたローカルの Git ID と、GitHub または GitLab の CLI
          のログイン（<code>gh</code>、<code>glab</code>）を表示します。これでどこからでも push、pull、プルリクエストの作成ができます。
        </li>
        <li>
          <strong>常時稼働。</strong>ログイン時に CloudCC を起動し（システムに合ったサービスをインストールします。管理者パスワードは不要です）、Claude
          の作業中はコンピューターをスリープさせず、ローカルネットワークからのアクセスを有効にします。
        </li>
        <li>
          <strong>デスクトップアプリ</strong>（任意、デスクトップのブラウザでのみ表示）。この CloudCC に接続するアプリのダウンロードリンクです。
        </li>
        <li>
          <strong>完了。</strong>スマートフォンで QR コードを読み取ると、そこで CloudCC が開きます。
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>パスワード：</strong>ユーザー名とパスワードでサインインします。</li>
        <li>
          <strong>二要素認証：</strong>オンにしている場合、続けて認証アプリの 6 桁のコードを求められます。代わりにリカバリーコードも使えます（各コード 1 回限り）。
        </li>
        <li>
          <strong>パスキー：</strong><strong>パスキーでサインイン</strong>を選びます。ブラウザがパスキーを許可するのは <code>https://</code>
          のアドレスと <code>localhost</code> だけで、パスキーは作成したアドレスに紐づきます。使うアドレスごとに追加してください（たとえば Tailscale
          のアドレスと独自ドメイン）。<code>http://</code> の LAN アドレスではパスワードを使ってください。
        </li>
        <li>
          <strong>デスクトップアプリでは：</strong>アプリのウィンドウはシステムのパスキーを使えないため、<strong>パスキーでサインイン</strong>
          を選ぶと既定のブラウザが開きます。そこで確認すると、ブラウザが使い捨てのコード（有効期間 2
          分）をアプリに渡します。ブラウザ自体はサインインしないままです。新しいパスキーはブラウザから追加してください。
        </li>
      </ul>
      <p>
        各デバイスには 30 日間有効な個別のセッションが発行されます。デバイスの確認とサインアウトは<strong>設定 › セキュリティ</strong>
        で行えます。パスワードを忘れた場合は、コンピューターで <code>cloudcc reset-password</code> を実行してください。
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>ホーム</strong>には、いま実行中のもの（あなたの対応を待っているセッションは強調表示されます）、最近のプロジェクト、最近のチャットが表示されます。
        <strong>プロジェクト</strong>、<strong>チャット</strong>、<strong>実行中</strong>にはそれぞれ専用のページがあり、
        <strong>Cmd/Ctrl+K</strong> ですべてを検索できます。
      </p>
      <ul>
        <li>
          <strong>プロジェクト</strong>は、コードらしく見えるフォルダです。<code>.git</code>、<code>package.json</code>、
          <code>pyproject.toml</code>、<code>Cargo.toml</code>、<code>go.mod</code>、<code>CLAUDE.md</code> などが目印です。Claude
          Code の worktree 内のセッションは、元のプロジェクトの下にまとめられます。どれでもピン留め、名前の変更、分類の変更ができます。
        </li>
        <li><strong>チャット</strong>は、それ以外の場所（ホームフォルダ、ダウンロード、作業用フォルダ）で始めたセッションです。</li>
        <li>
          <strong>実行中</strong>には、CloudCC で始めたセッション、同じコンピューターのターミナルや IDE で動いているセッション、コマンドを実行中のターミナルが表示されます。
        </li>
      </ul>
      <h3>プロジェクトを追加する</h3>
      <ul>
        <li><strong>フォルダを開く：</strong>コンピューター上のフォルダを参照するか、<code>~/code/app</code> のようなパスを貼り付けます。</li>
        <li>
          <strong>リポジトリをクローン：</strong>自分の GitHub リポジトリから選ぶ（GitHub CLI 経由。事前に <code>gh auth login</code>
          が必要）か、https または ssh の任意の git URL を貼り付けます。
        </li>
        <li><strong>新しいプロジェクト：</strong>空のフォルダを作ります。必要なら <code>git init</code> と README も作成します。</li>
      </ul>
      <p>
        新しいプロジェクトとクローンは<strong>プロジェクトフォルダ</strong>に置かれます。この場所は設定で変更できます。セッション内では、上部のバーで
        <strong>チャット</strong>、<strong>ターミナル</strong>、<strong>ファイル</strong>、<strong>Git</strong> を切り替えます。
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        チャットは VS Code 用 Claude Code 拡張機能と同じ見た目です。Claude
        の各ターンは、控えめなツール行が並ぶタイムラインとして表示され、差分を開いて確認できます。ここで始めたセッションは通常の Claude Code
        セッションなので、CLI や IDE にも表示されます。
      </p>
      <h3>メッセージ入力欄</h3>
      <ul>
        <li>
          <strong>モデル：</strong><strong>デフォルト</strong>では Claude Code がモデルを選びます。Opus、Fable、Sonnet、Haiku
          などのモデルを選ぶこともできます。同じメニューに<strong>思考レベル</strong>のスライダー（Low から Max まで）と
          <strong>Ultracode</strong> があります。Ultracode では Claude が作業を計画し、サブエージェントを実行します（対応するモデルのみ）。
        </li>
        <li>
          <strong>モード：</strong><strong>手動</strong>は編集やコマンドの前に確認し、<strong>編集を許可</strong>はプロジェクトのファイルを確認なしで編集し、
          <strong>プラン</strong>は何かを変更する前に調査して計画を示し、<strong>自動</strong>はリスクが低いと判断したものを実行して残りをブロックします。モードをクリックするか
          <strong>Shift+Tab</strong> で切り替えます。
        </li>
        <li>
          <strong><code>/</code> メニュー：</strong>コマンドと Skill（プロジェクト独自の Skill が先頭）に加え、ファイルの添付、会話の圧縮、Markdown
          へのエクスポート、使用量などがあります。
        </li>
        <li><strong><code>@</code> メンション：</strong><code>@</code> と入力すると、プロジェクトのファイルをメンションできます。</li>
        <li><strong>添付：</strong>ファイルを添付したり、画像を貼り付けやドロップで追加したりできます。</li>
        <li>
          <strong>音声入力：</strong>マイクをタップして話します。Claude Code 自身の音声入力とブラウザの音声入力のどちらを使うかは設定で選べます。ブラウザがマイクを許可するのは
          <code>https://</code> のアドレスか、CloudCC を動かしているコンピューター上だけです。
        </li>
        <li>Claude の作業中も入力を続けられます。メッセージはキューに入ります。セッションのコンテキスト使用量は入力欄の横に表示されます。</li>
      </ul>
      <h3>質問と承認</h3>
      <p>
        Claude が質問すると、メッセージ入力欄の上に表示されます。回答を 1 つ以上選ぶか、自分で入力するか、メモを添えられます。ツールの承認では
        <strong>許可</strong>、<strong>常に許可</strong>、<strong>拒否</strong>を選べます。Claude Code の <code>settings.json</code>
        にある権限ルールはそのまま適用されます。
      </p>
      <h3>エージェントマップとパネル</h3>
      <p>
        <strong>エージェントマップ</strong>には、すべてのサブエージェントの様子がリアルタイムで表示されます。何をしているか、かかった時間、使ったトークン数に加え、Claude
        のタスクリストも確認できます。ほかのパネルでは、プランの使用量、セッションのステータス、プロジェクトの <code>CLAUDE.md</code> を表示します。
      </p>
      <h3>お知らせ</h3>
      <p>
        チャット内のお知らせで、上限（5 時間または週間の上限に近づいたか達したか、いつリセットされるか）、エラー（Claude Code
        にログインしていない、過負荷、請求）、ターンが止まった理由がわかります。コンピューター上の別のアプリでセッションが開いている場合は、ここでその様子を追えます。メッセージを送ると、CloudCC
        からそのセッションを続けます。
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        各プロジェクトには専用のターミナルがあります。サーバー上で動く本物のシェル（PTY）です。どのデバイスでも同じタブが表示され、ページを閉じても動き続けます。新しいターミナル、フォルダを指定したターミナル、Claude
        Code CLI を開けます。
      </p>
      <p>
        <strong>このチャットを CLI で開く</strong>を選ぶと、いまのチャットをターミナルのタブで続けます。そこで Claude が動いている間、Web
        のチャットは読み取り専用になり、<strong>ターミナルへ移動</strong>のバーが表示されます。ターミナルで Claude を終了すると、再び編集できるようになります。
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        プロジェクトのファイルを閲覧し、シンタックスハイライト付きで編集できます（<strong>Cmd/Ctrl+S</strong>
        で保存）。アップロード、ダウンロード、名前の変更、削除もできます。ファイルマネージャーが開くのはプロジェクト内のパスだけです（シンボリックリンクも含む）。
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        変更と差分を確認し、ファイルをステージして、自分で書いたメッセージか Claude
        が書いたメッセージでコミットします。ブランチの切り替えと作成、pull、push、履歴の閲覧、プルリクエストの作成もできます。CloudCC
        はコンピューターにすでにある Git ID と <code>gh</code> または <code>glab</code> のログインを使います。
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        <strong>Plugin</strong> ページでは、各 Claude プロファイルが使えるものを管理します。インストール済みの Plugin、Marketplace
        とそのカタログ、Skill、MCP コネクタとそのステータスです。全体で有効にするか、1
        つのプロジェクトだけで有効にするかを選べます。カスタムコネクタの追加、Skill の編集、zip での Skill
        のアップロードもできます。コンピューター上でコードを実行する Plugin のインストールやコネクタの追加では、必ず事前に確認を求めます。
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        CLI や VS Code 拡張機能と同じように、チャットでは <strong>Claude in Chrome</strong> を使ってブラウザで作業したり、
        <strong>Claude のアーティファクト</strong>（claude.ai アカウント内のページ、スライド、ホワイトボード）を公開したりできます。それぞれのオン、オフはプロファイルごとに
        <strong>設定 › Claude プロファイル</strong>で切り替えます。ここで設定しない限り、Claude in Chrome は Claude Code 自身の設定に従います。
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        <code>~/.claude*</code> フォルダ 1 つが 1 つのプロファイルで、新しいセッションは選んだプロファイルで実行されます。
        <strong>アカウントと使用量</strong>には各プランの上限（5 時間と週間）が表示されます。数値は Claude Code の <code>/usage</code>
        と同じです。2 つ目のアカウントを追加するには、別の設定フォルダで一度 Claude Code にログインします。
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC は、Claude が承認を必要としたとき、質問したとき、完了したとき、エラーで止まったときに通知します。オプションで、サブエージェントの完了、時間のかかるターミナルコマンドの終了、使用量が上限に近づいたときにも通知できます。通知するイベントは
        <strong>設定 › 通知</strong>で選び、そこからテスト通知を送れます。
      </p>
      <ul>
        <li><strong>アプリ内：</strong>トースト、タブのタイトルの未読数、ファビコンのドット。</li>
        <li><strong>ブラウザ：</strong>ページが非表示のときのシステム通知。</li>
        <li>
          <strong>Web Push：</strong>コンピューターからスマートフォンに送られ、スマートフォンで CloudCC を閉じていても届きます。HTTPS が必要で、iPhone と
          iPad ではホーム画面に追加したアプリで動作します。
        </li>
        <li><strong>デスクトップアプリ：</strong>ネイティブ通知。ウィンドウが非表示のときも届きます。</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>リモートアクセス：</strong>ローカルネットワーク、Tailscale、独自ドメイン、または独自のプロキシ。</li>
        <li><strong>セキュリティ：</strong>パスワード、パスキー、二要素認証、サインイン中のデバイス。</li>
        <li><strong>通知：</strong>イベントとデバイス。</li>
        <li><strong>Claude プロファイル：</strong>名前、デフォルトのプロファイル、Claude in Chrome、アーティファクト。</li>
        <li><strong>Git アカウント</strong>と<strong>プロジェクトフォルダ</strong>。</li>
        <li><strong>常時稼働：</strong>ログイン時の起動と、コンピューターのスリープ防止。</li>
        <li><strong>外観：</strong>Graphite、Slate、Zinc、ライトのテーマ、アクセントカラー、表示サイズ、チャットの幅。</li>
        <li><strong>言語</strong>と<strong>音声入力</strong>。</li>
      </ul>
      <p>
        CloudCC のアプリ、このサイト、CLI は 11 の言語に対応しています。英語、ポルトガル語（ポルトガルとブラジル）、スペイン語、フランス語、ドイツ語、イタリア語、日本語、韓国語、繁体字中国語、インドネシア語です。
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        macOS、Windows、Linux 用のデスクトップアプリは、バックグラウンドサービスの上で動くネイティブウィンドウとトレイ（メニューバー）アイコンです。2
        つ目のサーバーを動かすことはありません。<a href="/ja/download/">ダウンロードページ</a>から入手できます。
      </p>
      <h3>このコンピューターか、別のコンピューターか</h3>
      <p>
        初回起動時に CloudCC をどこで動かすかを尋ね、その選択を記憶します。あとからアプリのメニューまたはトレイの<strong>接続を切り替え…</strong>で変更できます。
      </p>
      <ul>
        <li>
          <strong>このコンピュータを使う。</strong>CloudCC がまだない場合、アプリは内蔵の CloudCC
          でバックグラウンドサービスをインストールし、自身のウィンドウでセットアップを開きます。npm で CloudCC
          をインストール済みなら、動作中のサービスを見つけて接続し、アプリに含まれる新しいバージョンに切り替える前に確認します。
        </li>
        <li>
          <strong>別のコンピュータに接続。</strong>ほかの場所で動いている CloudCC のアドレス（Tailscale のアドレス、独自ドメイン、
          <code>http://192.168.1.64:4317</code> のような LAN アドレス）を入力します。アプリはそこで CloudCC
          が応答するか確認し、インターネット越しの <code>http://</code>
          には警告を出します。あとはブラウザと同じようにサインインします。このコンピューターには何もインストールされません。最近使ったアドレスは保存され、ワンクリックで再利用できます。
        </li>
      </ul>
      <h3>トレイとウィンドウ</h3>
      <p>
        <strong>ウィンドウを閉じても</strong>アプリはトレイに残り、サービスも動き続けるので、スマートフォンから引き続きコンピューターにアクセスできます。トレイには実行中のチャットと承認待ちが表示され、サービスの一時停止と再開、ログイン時に開く設定、アップデートの確認、アプリの終了、サービスを停止して終了ができます。通知はネイティブで、クリックするとウィンドウが再び開きます。
      </p>
      <h3>アップデート</h3>
      <p>
        アプリは GitHub Releases を確認します。Windows と Linux の AppImage はその場でアップデートされます。macOS
        では新しいバージョンが出るとアプリが知らせ、ダウンロードページを開きます。アップデート後もサービスは動き続けます。
      </p>
      <h3>初回起動</h3>
      <p>ビルドにはまだ署名がないため、アプリを開く前にシステムが一度確認を求めます。</p>
      <ul>
        <li>
          <strong>macOS：</strong>アプリケーションフォルダで CloudCC を右クリックして「開く」を選び、もう一度「開く」をクリックします。または、一度開こうとしてから「システム設定」›「プライバシーとセキュリティ」›「このまま開く」を選びます。あるいは次を実行します。
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows：</strong>SmartScreen に「Windows によって PC が保護されました」と表示されたら、「詳細情報」›「実行」をクリックします。</li>
        <li><strong>Linux：</strong>AppImage に実行権限を付けて実行するか、deb をインストールします。</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        App Store などのストアアプリはありません。CloudCC はプログレッシブ Web アプリ（PWA）です。スマートフォンで CloudCC
        のアドレスを開いてホーム画面に追加すると、アイコンが付き、全画面のアプリとして使えます。
      </p>
      <ul>
        <li><strong>iPhone と iPad：</strong>Safari で共有ボタンをタップし、「ホーム画面に追加」をタップします。</li>
        <li><strong>Android：</strong>Chrome でメニューを開き、「アプリをインストール」をタップします。</li>
      </ul>
      <p>
        <code>http://</code>（たとえば LAN アドレス）でも iPhone と iPad
        にはアプリを追加できますが、通知、パスキー、マイクには HTTPS が必要です。Android の Chrome ではブラウザのショートカットが追加されるだけです。HTTPS
        には<a href="#remote">Tailscale または独自ドメイン</a>を使ってください。
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC は常に <code>127.0.0.1</code> で待ち受けます。それ以外のアクセス方法は<strong>設定 › リモートアクセス</strong>で選びます。
      </p>
      <table>
        <thead><tr><th>方法</th><th>必要なもの</th><th>向いている用途</th></tr></thead>
        <tbody>
          <tr><td>ローカルネットワーク</td><td>なし</td><td>同じ Wi-Fi のスマートフォン（QR コード）</td></tr>
          <tr><td>Tailscale</td><td>各デバイスの Tailscale アプリ</td><td>ドメインなしでプライベートな HTTPS アクセス</td></tr>
          <tr><td>独自ドメイン（Cloudflare Tunnel）</td><td>Cloudflare DNS を使うドメイン</td><td>任意のブラウザから自分のアドレスで。ポート開放は不要</td></tr>
          <tr><td>上級者向け</td><td>独自のリバースプロキシ</td><td>既存の VPS、Caddy、nginx</td></tr>
        </tbody>
      </table>
      <h3>ローカルネットワーク</h3>
      <p>
        <strong>ローカルネットワーク</strong>をオンにすると、CloudCC は LAN アドレス（たとえば <code>http://192.168.1.42:4317</code>
        ）でも待ち受けます。スマートフォンで QR コードを読み取ってください。オン、オフを切り替えている間も localhost は使えます。
      </p>
      <h3>Tailscale</h3>
      <p>
        コンピューターとスマートフォンに <a href={TAILSCALE_DOWNLOAD}>Tailscale</a>
        をインストールし、両方に同じアカウントでサインインしてから、<strong>Tailscale</strong> を選びます。CloudCC が{' '}
        <code>tailscale serve</code> を実行し、自分のデバイスからだけアクセスできる <code>https://my-pc.tail1234.ts.net</code>{' '}
        のような HTTPS アドレスを用意します。
      </p>
      <h3>Cloudflare Tunnel で独自ドメイン（ガイド付き）</h3>
      <ol>
        <li>
          <code>cloudflared</code> をインストールします（Linux では <a href={CLOUDFLARED_LINUX}>Linux 用パッケージ</a>を使ってください）。
          <CloudflaredBlock />
        </li>
        <li>
          ドメインの DNS は Cloudflare にある必要があります（無料プランで十分です）。ドメインの登録先はそのままで、ネームサーバーを変更するだけです。Web
          サイトとメールのレコードが引き継がれたか確認してください。
        </li>
        <li>
          CloudCC で<strong>独自ドメイン</strong>を選び、Cloudflare にサインインしてドメインを選び、<code>claude.example.com</code>{' '}
          のようなホスト名を入力します。
        </li>
      </ol>
      <p>CloudCC がトンネルと DNS レコードを作成し、再起動後もトンネルを動かし続けます。ルーターのポートを開ける必要はありません。</p>
      <h3>上級者向け：独自のプロキシを使う</h3>
      <p>任意のリバースプロキシをローカルポートに向け、そのアドレスを<strong>公開 URL</strong> に入力します。Caddy の場合は次のとおりです。</p>
      <CaddyBlock />
      <p>プロキシが WebSocket を転送することを確認してください。チャットとターミナルに必要です（Caddy と最近の nginx は転送します）。</p>
      <p>
        <strong>注意：</strong>CloudCC をインターネットに公開すると、サインインページも公開されます。強力なパスワードを使い、パスキーか二要素認証を追加してください。
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC はログイン時に起動し、止まったら再起動するようにできます。セットアップで提案されるほか、<code>cloudcc service install</code>{' '}
        でも設定できます。<strong>あなたのユーザー専用</strong>にインストールされるので、管理者パスワードを求められることはありません。
      </p>
      <table>
        <thead><tr><th>システム</th><th>起動の仕組み</th><th>スリープ防止</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>ログオン時に実行するタスク スケジューラのタスク <code>CloudCC</code>（非表示ウィンドウ）</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd ユーザーユニット <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        <code>npx</code> で CloudCC を起動した場合、サービスのインストール時にまず CloudCC をグローバルにインストールするので、サービスが npm
        の一時キャッシュに依存することはありません。スリープ防止は設定でオフにできます。
      </p>
      <h3>再起動したあと</h3>
      <p>
        CloudCC（またはコンピューター）を再起動すると、その中で動いていたチャットとターミナルは閉じられます。ターンの途中だったチャットには Claude
        が止まった理由と<strong>続行</strong>ボタンが表示されます。再起動で閉じたチャットにメッセージを送ると、失敗せずにセッションを再開します。
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>コマンド</th><th>内容</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>CloudCC を起動します（<code>cloudcc start</code> と同じ）。そのポートですでに動いていれば、開くだけです。</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>ポート（デフォルトは 4317）とアドレス（デフォルトは <code>127.0.0.1</code>、ローカルネットワークのアクセスがオンなら <code>0.0.0.0</code>）を指定して起動します。必要ならブラウザを開かずに起動できます。</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>一度だけ使えるセットアップリンクを表示し、開きます。</td></tr>
          <tr><td><code>cloudcc status</code></td><td>CloudCC が動いているかを表示します。</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>バックグラウンドサービスをインストールして起動します。</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>バックグラウンドサービスを削除します。</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>サービスの状態を表示します。</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>バックグラウンドサービスを起動します。</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>サービスを停止します（次回のログイン時に再び起動します）。</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>新しいパスワードを設定します。二要素認証もオフになり、すべてのデバイスがサインアウトされます。</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>コマンドのヘルプを表示します。</td></tr>
        </tbody>
      </table>
      <h3>グローバルオプション</h3>
      <table>
        <thead><tr><th>オプション</th><th>内容</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>メッセージの言語：<code>en</code>、<code>pt-PT</code>、<code>pt-BR</code>、<code>es</code>、<code>fr</code>、<code>de</code>、<code>it</code>、<code>ja</code>、<code>ko</code>、<code>zh-TW</code>、<code>id</code>。</td></tr>
          <tr><td><code>-v, --version</code></td><td>バージョンを表示します。</td></tr>
          <tr><td><code>-h, --help</code></td><td>ヘルプを表示します。</td></tr>
        </tbody>
      </table>
      <p>
        <code>--lang</code> がない場合、CLI は <code>CLOUDCC_LANG</code>、<code>LC_ALL</code>、<code>LC_MESSAGES</code>、
        <code>LANG</code>、システムのロケールの順に使います。
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC は自身のデータを <code>~/.cloudcc</code>（または <code>CLOUDCC_HOME</code>）に保存します。</p>
      <table>
        <thead><tr><th>パス</th><th>内容</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>アカウント（Argon2 ハッシュ）、パスキー、デバイスのセッション、プロファイル、保存したプロジェクト、リモートアクセスの設定。あなただけが読み取れます。</td></tr>
          <tr><td><code>meta.json</code></td><td>ピン留め、名前を変えたセッション、プロジェクトの上書き設定。</td></tr>
          <tr><td><code>notifications.json</code></td><td>通知の設定、Web Push の購読、VAPID キー。</td></tr>
          <tr><td><code>interrupted.json</code></td><td>再起動でターンの途中に中断されたチャット。</td></tr>
          <tr><td><code>icons/</code></td><td>Plugin とコネクタのアイコンのキャッシュ。</td></tr>
          <tr><td><code>desktop-token</code></td><td>デスクトップアプリがトレイの状態を読むためのトークン。</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>バックグラウンドサービスの出力。</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC は Claude Code のセッションファイルを<strong>読み取る</strong>だけで、編集することはありません。ピン留めと名前は{' '}
        <code>meta.json</code> に保存されます。
      </p>
      <h3>環境変数</h3>
      <table>
        <thead><tr><th>変数</th><th>デフォルト</th><th>意味</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>CloudCC がデータを保存する場所。</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>ホームフォルダ</td><td><code>.claude*</code> プロファイルを探すフォルダ。</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>システムのロケール</td><td>CLI の言語。</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Agent SDK に同梱</td><td>Plugin のコマンドに使う Claude Code バイナリのパス。</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>未設定</td><td>この実行では、バックグラウンドサービスのインストール、起動、停止を行いません。</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>未設定</td><td>サーバーのエラー、通知のエラー、Claude の stderr を出力します。</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC にサインインした人は、あなたのコンピューターのターミナルを使えます。CloudCC はそれを前提に作られています。</p>
      <ul>
        <li><strong>デフォルトは localhost のみ。</strong>ローカルネットワークとリモートアクセスは、自分でオンにした場合だけ有効です。</li>
        <li><strong>一度だけ使えるセットアップリンク：</strong>アカウントを作れるのは、あなたのターミナルを見られる人だけです。</li>
        <li><strong>パスワード：</strong>英字、数字、記号を含む 6 文字以上。よく使われるパスワードやユーザー名と照合し、Argon2id でハッシュ化します。</li>
        <li><strong>パスキー</strong>（WebAuthn）と、任意の TOTP アプリによる<strong>二要素認証</strong>、さらに使い捨てのリカバリーコード。</li>
        <li><strong>ロックアウト：</strong>サインインに 5 回失敗すると（パスワードまたはパスキー）、15 分間サインインがロックされます。</li>
        <li><strong>デバイスのセッション：</strong>30 日間有効な HttpOnly、SameSite の Cookie。設定に一覧表示され、1 つずつ取り消せます。パスワードを変更すると、ほかのすべてのデバイスがサインアウトされます。</li>
        <li><strong>クロスサイト対策：</strong>状態を変更するリクエストと WebSocket は、CloudCC のページ自身から来たものでなければなりません。</li>
        <li><strong>ファイルはプロジェクト内に限定：</strong>ファイルマネージャーはプロジェクト外のパスを拒否します（シンボリックリンクも含む）。</li>
        <li><strong>コードはあなたが許可したときだけ実行：</strong>Plugin のインストールや stdio MCP サーバーの追加では、事前に確認を求めます。</li>
        <li><strong>Claude の権限設定はそのまま適用：</strong>モードと <code>settings.json</code> のルールは CLI と同じように働き、承認がブラウザに表示されるだけです。</li>
      </ul>
      <p>脆弱性を見つけた場合は <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a> を参照してください。</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>ブラウザが開かない</h3>
      <p>ターミナルに表示されたリンクをコピーしてください。なくした場合は <code>cloudcc setup</code> を実行します。</p>
      <h3>ポート 4317 がすでに使われている</h3>
      <p>
        <code>cloudcc start --port 4318</code> を実行してください。CloudCC 自体がすでに動いている場合（たとえばサービスとして）、
        <code>cloudcc</code> はそれを開くだけです。<code>cloudcc service status</code> で、何がインストールされ動いているかを確認できます。
      </p>
      <h3>パスワードを忘れた、またはスマートフォンをなくした</h3>
      <p>コンピューターで <code>cloudcc reset-password</code> を実行してください。二要素認証もオフになり、すべてのデバイスがサインアウトされます。</p>
      <h3>チャットで「Claude にログインしていません」などの認証エラーが出る</h3>
      <p>
        CloudCC は既存の Claude Code のログインを使います。ターミナルで <code>claude</code> を実行してログインしてください（または{' '}
        <code>/login</code>）。2 つ目のプロファイルでは、<code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> を一度実行し、そこでログインします。
      </p>
      <h3>スマートフォンから LAN アドレスにアクセスできない</h3>
      <p>設定でローカルネットワークをオンにし、両方のデバイスが同じ Wi-Fi にあることを確認して、ファイアウォールで Node.js（または CloudCC アプリ）を許可してください。</p>
      <h3>スマートフォンに通知が届かない</h3>
      <p>Web Push には HTTPS（Tailscale または独自ドメイン）が必要です。iPhone と iPad では、ホーム画面に追加したアプリでのみ動作します。設定 › 通知からテスト通知を送ってみてください。</p>
      <h3>マイクがブロックされる</h3>
      <p>ブラウザがマイクを許可するのは <code>https://</code> のアドレスか <code>localhost</code> だけです。Tailscale か独自ドメインを使うか、コンピューター上で直接 CloudCC を開いてください。</p>
      <h3>macOS でターミナルが開かない</h3>
      <p><code>npm i -g cloudcc</code> で再インストールしてください。CloudCC は起動時にターミナルヘルパーの権限を修復します。</p>
      <h3>Linux で再起動後にサービスが起動しない</h3>
      <p>lingering を有効にすると、ログインしていなくてもユーザーサービスが動き続けます。<code>loginctl enable-linger $USER</code> を実行してください（一度パスワードを求められることがあります）。</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Anthropic の公式製品ですか？</h3>
      <p>
        いいえ。CloudCC はコミュニティのプロジェクトで、Anthropic とは提携していません。公式の Claude Agent SDK と、あなた自身の Claude Code
        のログインを使います。
      </p>
      <h3>料金はかかりますか？</h3>
      <p>CloudCC は無料のオープンソースです。Claude の利用分は、通常どおり Claude のプランまたは API キーで請求されます。</p>
      <h3>コードは CloudCC のサーバーを経由しますか？</h3>
      <p>
        いいえ。CloudCC はあなたのコンピューターで動きます。外に出るのは、Claude Code がもともと Anthropic に送っているものだけです。Cloudflare や
        Tailscale を使う場合、通信はそれらのネットワーク上のあなた自身のアカウントを暗号化されて通り、間に CloudCC のサービスは入りません。
      </p>
      <h3>複数の Claude アカウントで使えますか？</h3>
      <p>はい。<code>~/.claude*</code> フォルダはそれぞれプロファイルになり、新しいセッションは選んだプロファイルで実行されます。使用量ページには各プランの上限が表示されます。</p>
      <h3>デスクトップアプリは必要ですか？</h3>
      <p>いいえ。<code>npx cloudcc</code> でも、ブラウザで同じ CloudCC を使えます。アプリはウィンドウ、トレイアイコン、ネイティブ通知を加え、Node.js なしでインストールできます。</p>
      <h3>バグはどこに報告すればよいですか？</h3>
      <p><a href={`${GITHUB}/issues`}>GitHub</a> で Issue を作成してください。</p>
    </>
  ),
};

export default docs;
