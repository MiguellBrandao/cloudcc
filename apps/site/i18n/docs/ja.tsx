import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'インストール',
  desktop: 'デスクトップアプリ',
  'first-run': '初回起動',
  onboarding: '初期設定',
  using: 'CloudCC の使い方',
  remote: 'リモートアクセス',
  service: 'バックグラウンドサービス',
  cli: 'CLI リファレンス',
  security: 'セキュリティモデル',
  troubleshooting: 'トラブルシューティング',
  faq: 'よくある質問',
};

const docs: DocsContent = {
  meta: {
    title: 'ドキュメント',
    description: 'CloudCC をインストールして設定し、どこからでもアクセスし、macOS、Windows、Linux でバックグラウンドサービスとして動かす方法。',
  },
  eyebrow: 'ドキュメント',
  title: 'CloudCC ドキュメント',
  onThisPage: 'このページの内容',
  backHome: 'ホームに戻る',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC はあなたのコンピューターで動く小さなサーバーで、Claude Code 用のフル機能の Web インターフェースを提供します。プロジェクト、チャット、実行中のセッション、本物のシェル、ファイル、Git。スマホやノート PC、独自ドメインから開けます。
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        同じコンピューターに <strong>Claude Code がインストールされ、ログイン済み</strong>である必要があります (ターミナルで一度 <code>claude</code> を実行してください)。次のいずれかを選びます。
      </p>
      <h3>npx (おすすめ)</h3>
      <NpxBlock />
      <p>Node.js 22 以降が必要です。グローバルには何もインストールせず、最新バージョンを実行します。</p>
      <h3>macOS / Linux 用スクリプト</h3>
      <CurlBlock />
      <p>Node.js 22 以降があるか確認し、npm で <code>cloudcc</code> パッケージをグローバルにインストールしてから起動します。</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Node.js がなければ winget でインストールし、続けて CloudCC をインストールします。CloudCC 自体に管理者権限は不要です。</p>
      <h3>グローバルインストール</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC には macOS、Windows、Linux 向けのアプリもあります。バックグラウンドサービスの上で動く、ネイティブウィンドウとトレイアイコンです。<a href="/ja/download/">ダウンロードページ</a>から入手できます。
      </p>
      <ul>
        <li><strong>CloudCC がまだない場合:</strong> アプリが内蔵の CloudCC でバックグラウンドサービスをインストールし、自身のウィンドウでセットアップを開きます。Node.js は不要です。</li>
        <li><strong>npm で CloudCC をインストール済みの場合:</strong> アプリが動作中のサービスを見つけて接続します。</li>
        <li><strong>ウィンドウを閉じても</strong> CloudCC はトレイ (macOS ではメニューバー) に残るので、スマートフォンから引き続きアクセスできます。</li>
      </ul>
      <h3>初回起動</h3>
      <p>アプリはまだ署名されていないため、開く前にシステムが一度だけ確認します。</p>
      <ul>
        <li><strong>macOS:</strong> 「アプリケーション」の CloudCC を右クリック ›「開く」を選び、もう一度「開く」をクリックします。または一度開いてから「システム設定」›「プライバシーとセキュリティ」›「このまま開く」をクリックします。</li>
        <li><strong>Windows:</strong> SmartScreen に「Windows によって PC が保護されました」と表示されたら、「詳細情報」›「実行」をクリックします。</li>
        <li><strong>Linux:</strong> AppImage に実行権限を付けて (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) 起動するか、deb をインストールします (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>)。</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        サーバーの準備ができると、CloudCC は <code>http://localhost:4317/setup?token=…</code> で<strong>ブラウザを自動で開きます</strong>。トークンはターミナルに表示され、一度だけ使えます。同じネットワーク上の他の人が、あなたより先にセットアップを乗っ取ることはできません。
      </p>
      <p>
        画面のないマシン (SSH 経由など) ではブラウザを開けないため、セットアップのリンクは表示されるだけです。SSH トンネルを使って別のデバイスから開いてください：<code>ssh -L 4317:localhost:4317 your-machine</code>。
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>アカウント</strong>：ユーザー名とパスワード (12 文字以上、よく使われるものや漏えいしたものは不可、ユーザー名とは別のもの)。Argon2 ハッシュとして保存されます。</li>
        <li><strong>2 要素認証</strong> (任意)：6 桁のコードを使う認証アプリ。スキップして、あとから設定で有効にできます。</li>
        <li><strong>Claude のプロファイル</strong>：セッションのある <code>~/.claude*</code> フォルダがそれぞれ 1 つのアカウントです。表示するものを選んで名前を付けます。プロファイルが 1 つだけなら、プロファイルの切り替えは表示されません。</li>
        <li><strong>Git アカウント</strong>：CloudCC はローカルの Git の ID と、GitHub/GitLab CLI のログイン (<code>gh</code>、<code>glab</code>) を読み取ります。</li>
        <li><strong>常に起動</strong>：コンピューターの起動時に開始し、Claude の作業中はスリープさせず、リモートアクセスの方法を選びます。OS はマシン上で判別されるので、適切なサービスがインストールされます。</li>
        <li><strong>完了</strong>：QR コードを読み取ると、スマホで CloudCC が開きます。</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>プロジェクト</strong>はコードらしいフォルダです (<code>.git</code> フォルダ、<code>package.json</code>、<code>CLAUDE.md</code> など)。チャット、ファイル、ソース管理が使えます。</li>
        <li><strong>チャット</strong>はそれ以外の場所 (ホーム、ダウンロード、作業用フォルダ) で始めたセッションです。</li>
        <li><strong>実行中</strong>には、CloudCC で始めたセッションと、同じコンピューターのターミナルや IDE で動いているセッションが表示されます。</li>
        <li><strong>アーカイブ</strong>すると、メインの一覧からセッションが非表示になります。元の <code>.jsonl</code> ファイルが変更されることはありません。</li>
        <li>セッション内では、<strong>チャット</strong> (モデル、推論の強さ、権限モード、添付ファイル、スラッシュコマンド、承認)、<strong>シェル</strong> (本物のターミナル)、<strong>ファイル</strong>、<strong>Git</strong> を切り替えられます。</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>CloudCC はデフォルトで <code>127.0.0.1:4317</code> で待ち受けます。外部からアクセスする方法をひとつ選んでください。</p>
      <table>
        <thead><tr><th>方法</th><th>必要なもの</th><th>向いている用途</th></tr></thead>
        <tbody>
          <tr><td>ローカルネットワーク</td><td>なし</td><td>同じ Wi-Fi にいるスマホ</td></tr>
          <tr><td>Tailscale</td><td>各デバイスに Tailscale アプリ</td><td>ドメインなしのプライベートなアクセス</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Cloudflare DNS を使っているドメイン</td><td>どのブラウザからでも使える独自のアドレス</td></tr>
          <tr><td>上級者向け</td><td>自前のリバースプロキシ</td><td>既存の VPS、Caddy、nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (ガイド付き)</h3>
      <ol>
        <li><code>cloudflared</code> をインストールします (<code>brew install cloudflared</code>、<code>winget install Cloudflare.cloudflared</code>、または Linux のパッケージマネージャー)。</li>
        <li>設定 › リモートアクセスで <strong>独自ドメイン</strong> を選び、Cloudflare にログインします。ドメインを選択します。</li>
        <li>使いたいアドレスを入力します (例：<code>claude.yourdomain.com</code>)。CloudCC がトンネルと DNS レコードを作成し、トンネルを起動します。</li>
      </ol>
      <p>
        <strong>ネームサーバー：</strong>Cloudflare の無料プランでは、ドメインの DNS を Cloudflare に置く必要があります。ドメインの登録先(Hostinger、GoDaddy など) はそのままで、ネームサーバーを変更するだけです。Cloudflare は既存の DNS レコードを取り込みますが、Web サイトとメールのレコードが正しく移行されたか確認してください。
      </p>
      <h3>Tailscale</h3>
      <p>
        コンピューターとスマホに Tailscale をインストールし、同じアカウントでログインします。設定 › リモートアクセスで<strong>Tailscale</strong> を選ぶと、CloudCC が <code>tailscale serve</code> を実行し、<code>my-pc.tail1234.ts.net</code> のような HTTPS アドレスを発行します。
      </p>
      <h3>上級者向け：自前のプロキシ</h3>
      <p>任意のリバースプロキシをローカルのポートに向け、公開アドレスを <strong>公開 URL</strong> に貼り付けます。Caddy の場合：</p>
      <CaddyBlock />
      <p>プロキシが WebSocket を転送することを確認してください (Caddy と最近の nginx は対応しています)。</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC は現在のユーザーにのみインストールされるため、管理者パスワードを求めることはありません。</p>
      <table>
        <thead><tr><th>OS</th><th>起動方法</th><th>スリープ防止</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td><code>{MAC_AGENT}</code> の LaunchAgent</td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>ログオン時に実行される Task Scheduler のタスク <code>CloudCC</code></td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd のユーザーユニット <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>コマンド</th><th>内容</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>サーバーを起動します (デフォルトのコマンド)。</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>新しい 1 回限りのセットアップリンクを表示します。</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>バックグラウンドサービスを管理します。</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>ターミナルから新しいパスワードを設定します。</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>バージョンを表示します。</td></tr>
        </tbody>
      </table>
      <p>データは <code>~/.cloudcc</code> に保存されます (設定、セッションのインデックス、ログ)。</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>ログインした人は誰でも、あなたのコンピューターでコマンドを実行できます。パスワードは SSH 鍵と同じように扱ってください。</li>
        <li>デフォルトでは localhost のみです。LAN とトンネルは明示的に有効にします。</li>
        <li>パスワードは Argon2 でハッシュ化されます。5 回失敗するとログインが 15 分間ロックされます。</li>
        <li>任意で TOTP の 2 要素認証を使えます。デバイスごとのセッションはリモートからログアウトできます。</li>
        <li>ファイルマネージャーで開けるのは、既知のプロジェクトのフォルダだけです。</li>
        <li>Claude Code の権限モードと <code>settings.json</code> のルールはそのまま適用され、承認はブラウザに表示されます。</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>「Claude Code is not signed in」と表示される</h3>
      <p>同じコンピューターのターミナルで <code>claude</code> を実行してログインし、CloudCC を再読み込みしてください。</p>
      <h3>ポート 4317 が使用中</h3>
      <p>別のポートで起動します：<code>cloudcc start --port 4400</code>。</p>
      <h3>スマホから LAN のアドレスにアクセスできない</h3>
      <p>設定でローカルネットワークを有効にし、両方のデバイスが同じ Wi-Fi にあることを確認して、ファイアウォールで Node.js を許可してください。</p>
      <h3>macOS でシェルが開かない</h3>
      <p><code>npm i -g cloudcc</code> で再インストールしてください。CloudCC は起動時にターミナルヘルパーの権限を修復します。</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Anthropic の公式製品ですか？</h3>
      <p>いいえ。CloudCC はコミュニティプロジェクトであり、Anthropic とは提携していません。</p>
      <h3>コードがコンピューターの外に送られますか？</h3>
      <p>Claude Code がもともと Anthropic に送るものだけです。CloudCC はローカルで動き、トンネルを使う場合の通信はあなた自身の Cloudflare または Tailscale のアカウントを経由します。</p>
      <h3>複数の Claude アカウントで使えますか？</h3>
      <p>はい。<code>~/.claude*</code> フォルダがそれぞれプロファイルになり、新しいセッションは選んだプロファイルで実行されます。</p>
      <h3>バグはどこに報告すればいいですか？</h3>
      <p>
        <a href={GITHUB}>GitHub</a> で issue を作成してください。
      </p>
    </>
  ),
};

export default docs;
