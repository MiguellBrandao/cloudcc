import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: '安裝',
  desktop: '桌面 App',
  'first-run': '首次執行',
  onboarding: '初始設定',
  using: '使用 CloudCC',
  remote: '遠端存取',
  service: '背景服務',
  cli: 'CLI 參考',
  security: '安全模型',
  troubleshooting: '疑難排解',
  faq: '常見問題',
};

const docs: DocsContent = {
  meta: {
    title: '文件',
    description: '安裝並設定 CloudCC、從任何地方連線，並在 macOS、Windows 和 Linux 上以背景服務執行。',
  },
  eyebrow: '說明文件',
  title: 'CloudCC 文件',
  onThisPage: '本頁內容',
  backHome: '回到首頁',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC 是在你電腦上執行的小型伺服器，為 Claude Code 提供完整的網頁介面：專案、對話、執行中的工作階段、真正的終端機、檔案和 Git。你可以用手機、筆電或你自己的網域開啟它。
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        同一台電腦上必須<strong>已安裝並登入 Claude Code</strong>（在終端機執行一次 <code>claude</code>）。從下列方式擇一：
      </p>
      <h3>npx（推薦）</h3>
      <NpxBlock />
      <p>需要 Node.js 22 以上。直接執行最新版本，不會在全域安裝任何東西。</p>
      <h3>macOS / Linux 腳本</h3>
      <CurlBlock />
      <p>檢查是否有 Node.js 22 以上，用 npm 在全域安裝 <code>cloudcc</code> 套件，然後啟動。</p>
      <h3>Windows（PowerShell）</h3>
      <PsBlock />
      <p>如果沒有 Node.js，會先用 winget 安裝，再安裝 CloudCC。CloudCC 本身不需要系統管理員權限。</p>
      <h3>全域安裝</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC 也有適用於 macOS、Windows 和 Linux 的 App：在背景服務之上提供原生視窗與系統匣圖示。請到<a href="/zh-TW/download/">下載頁面</a>取得。
      </p>
      <ul>
        <li><strong>還沒有 CloudCC：</strong>App 會用內建的 CloudCC 安裝背景服務，然後在自己的視窗中開啟設定。不需要 Node.js。</li>
        <li><strong>已用 npm 安裝 CloudCC：</strong>App 會找到正在執行的服務並連線。</li>
        <li><strong>關閉視窗</strong>後 CloudCC 仍留在系統匣（macOS 為選單列），所以手機仍然可以連到你的電腦。</li>
      </ul>
      <h3>第一次開啟</h3>
      <p>App 尚未簽署，因此系統會在開啟前詢問一次：</p>
      <ul>
        <li><strong>macOS：</strong>在「應用程式」中以右鍵按一下 CloudCC ›「打開」，再按一次「打開」。或先開啟一次，然後前往「系統設定」›「隱私權與安全性」›「強制打開」。</li>
        <li><strong>Windows：</strong>如果 SmartScreen 顯示「Windows 已保護您的電腦」，請按「其他資訊」›「仍要執行」。</li>
        <li><strong>Linux：</strong>將 AppImage 設為可執行（<code>chmod +x CloudCC-linux-x86_64.AppImage</code>）後執行，或安裝 deb（<code>sudo apt install ./CloudCC-linux-amd64.deb</code>）。</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        伺服器準備好後，CloudCC 會<strong>自動開啟瀏覽器</strong>，前往 <code>http://localhost:4317/setup?token=…</code>。權杖會顯示在終端機中，而且只能使用一次：同一網路上的其他人無法搶在你之前完成設定。
      </p>
      <p>
        在沒有螢幕的機器上（例如透過 SSH），瀏覽器無法開啟，所以只會顯示設定連結。請透過 SSH 通道從另一台裝置開啟：<code>ssh -L 4317:localhost:4317 your-machine</code>。
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>帳號</strong>：使用者名稱和密碼（至少 12 個字元，不能是常見或外洩過的密碼，也不能和使用者名稱相同）。以 Argon2 雜湊儲存。</li>
        <li><strong>雙重驗證</strong>（選用）：使用 6 位數驗證碼的驗證器 App。可以先略過，之後再到設定中開啟。</li>
        <li><strong>Claude 設定檔</strong>：每個含有工作階段的 <code>~/.claude*</code> 資料夾都是一個帳號。選擇要顯示哪些並為它們命名。只有一個設定檔時，設定檔切換器會隱藏。</li>
        <li><strong>Git 帳號</strong>：CloudCC 會讀取你本機的 Git 身分，以及 GitHub/GitLab CLI 的登入狀態（<code>gh</code>、<code>glab</code>）。</li>
        <li><strong>隨時待命</strong>：隨電腦開機啟動、在 Claude 工作時防止電腦休眠，並選擇遠端存取方式。作業系統會在本機偵測，所以會安裝正確的服務。</li>
        <li><strong>完成</strong>：掃描 QR 碼，在手機上開啟 CloudCC。</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>專案</strong>是看起來像程式碼的資料夾（有 <code>.git</code> 資料夾、<code>package.json</code>、<code>CLAUDE.md</code> 等）。可以使用對話、檔案和版本控制。</li>
        <li><strong>對話</strong>是在其他地方（家目錄、下載、暫存資料夾）開始的工作階段。</li>
        <li><strong>執行中</strong>會顯示在 CloudCC 中開始的工作階段，以及在同一台電腦的終端機或 IDE 中執行的工作階段。</li>
        <li><strong>封存</strong>會把工作階段從主要列表中隱藏。原始的 <code>.jsonl</code> 檔案永遠不會被修改。</li>
        <li>在工作階段中，你可以切換 <strong>對話</strong>（模型、推理強度、權限模式、附件、斜線指令、核准）、<strong>終端機</strong>（真正的終端機）、<strong>檔案</strong>和 <strong>Git</strong>。</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>CloudCC 預設監聽 <code>127.0.0.1:4317</code>。選擇一種從外部連線的方式：</p>
      <table>
        <thead><tr><th>方式</th><th>你需要</th><th>適合</th></tr></thead>
        <tbody>
          <tr><td>區域網路</td><td>不需要任何東西</td><td>連在同一個 Wi-Fi 的手機</td></tr>
          <tr><td>Tailscale</td><td>每台裝置上的 Tailscale App</td><td>私人存取，不需要網域</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>使用 Cloudflare DNS 的網域</td><td>任何瀏覽器都能用的專屬網址</td></tr>
          <tr><td>進階</td><td>自己的反向代理</td><td>現有的 VPS、Caddy、nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel（引導設定）</h3>
      <ol>
        <li>安裝 <code>cloudflared</code>（<code>brew install cloudflared</code>、<code>winget install Cloudflare.cloudflared</code> 或你的 Linux 套件管理工具）。</li>
        <li>在 設定 › 遠端存取 中選擇 <strong>自訂網域</strong>，並登入 Cloudflare。選擇網域。</li>
        <li>輸入你想要的網址，例如 <code>claude.yourdomain.com</code>。CloudCC 會建立通道和 DNS 記錄，並啟動通道。</li>
      </ol>
      <p>
        <strong>名稱伺服器：</strong>Cloudflare 免費方案需要把網域的 DNS 放在 Cloudflare 上。網域仍然註冊在原本的地方（Hostinger、GoDaddy 等），你只需要更改名稱伺服器。Cloudflare 會匯入現有的 DNS 記錄，但請確認網站和電子郵件的記錄都有正確搬過來。
      </p>
      <h3>Tailscale</h3>
      <p>
        在電腦和手機上安裝 Tailscale，並用同一個帳號登入。在 設定 › 遠端存取 中選擇 <strong>Tailscale</strong>：CloudCC 會執行<code>tailscale serve</code>，並給你一個像 <code>my-pc.tail1234.ts.net</code> 這樣的 HTTPS 網址。
      </p>
      <h3>進階：自備反向代理</h3>
      <p>把任何反向代理指向本機連接埠，再把公開網址貼到 <strong>公開網址</strong>。以 Caddy 為例：</p>
      <CaddyBlock />
      <p>請確認代理會轉送 WebSocket（Caddy 和較新版本的 nginx 都支援）。</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC 只會為你的使用者帳號安裝，所以永遠不會要求系統管理員密碼。</p>
      <table>
        <thead><tr><th>系統</th><th>啟動方式</th><th>防止休眠的方式</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>位於 <code>{MAC_AGENT}</code> 的 LaunchAgent</td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>登入時執行的 Task Scheduler 工作 <code>CloudCC</code></td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd 使用者單元 <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>指令</th><th>作用</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>啟動伺服器（預設指令）。</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>顯示一個新的一次性設定連結。</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>管理背景服務。</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>從終端機設定新密碼。</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>顯示版本。</td></tr>
        </tbody>
      </table>
      <p>資料存放在 <code>~/.cloudcc</code>（設定、工作階段索引、記錄檔）。</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>任何已登入的人都能在你的電腦上執行指令。請像對待 SSH 金鑰一樣保管你的密碼。</li>
        <li>預設只允許 localhost。區域網路和通道需要明確開啟。</li>
        <li>密碼以 Argon2 雜湊；登入失敗 5 次後會鎖定 15 分鐘。</li>
        <li>可選用 TOTP 雙重驗證，每台裝置的工作階段都能從遠端登出。</li>
        <li>檔案管理只會開啟已知專案的資料夾。</li>
        <li>Claude Code 的權限模式和你的 <code>settings.json</code> 規則依然有效；核准請求會顯示在瀏覽器中。</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>出現「Claude Code is not signed in」</h3>
      <p>在同一台電腦的終端機執行 <code>claude</code> 並登入，然後重新整理 CloudCC。</p>
      <h3>連接埠 4317 已被佔用</h3>
      <p>改用其他連接埠啟動：<code>cloudcc start --port 4400</code>。</p>
      <h3>手機連不到區域網路位址</h3>
      <p>在設定中開啟區域網路，確認兩台裝置連在同一個 Wi-Fi，並在防火牆中允許 Node.js。</p>
      <h3>在 macOS 上終端機打不開</h3>
      <p>用 <code>npm i -g cloudcc</code> 重新安裝；CloudCC 啟動時會修復終端機輔助程式的權限。</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>這是 Anthropic 的官方產品嗎？</h3>
      <p>不是。CloudCC 是社群專案，與 Anthropic 無關。</p>
      <h3>我的程式碼會離開我的電腦嗎？</h3>
      <p>只有 Claude Code 原本就會傳給 Anthropic 的內容。CloudCC 在本機執行；使用通道時，流量會經過你自己的 Cloudflare 或 Tailscale 帳號。</p>
      <h3>可以搭配多個 Claude 帳號使用嗎？</h3>
      <p>可以。每個 <code>~/.claude*</code> 資料夾都是一個設定檔，新的工作階段會用你選擇的設定檔執行。</p>
      <h3>要在哪裡回報錯誤？</h3>
      <p>
        請到 <a href={GITHUB}>GitHub</a> 開一個 issue。
      </p>
    </>
  ),
};

export default docs;
