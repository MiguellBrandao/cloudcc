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
  start: '開始使用',
  use: '使用 CloudCC',
  anywhere: 'App 與存取',
  reference: '參考',
};

const toc: DocsContent['toc'] = {
  install: '安裝',
  'first-run': '首次執行',
  'sign-in': '登入',
  home: '專案與對話',
  chat: '對話',
  terminal: '終端機',
  files: '檔案',
  git: 'Git',
  plugins: 'Plugin、Skill 與連接器',
  'chrome-artifacts': 'Claude in Chrome 與 Artifact',
  accounts: '帳號與用量',
  notifications: '通知',
  settings: '設定與語言',
  desktop: '桌面 App',
  phone: '在手機上使用',
  remote: '遠端存取',
  service: '背景服務',
  cli: 'CLI 參考',
  config: '設定與資料',
  security: '安全性',
  troubleshooting: '疑難排解',
  faq: '常見問題',
};

const docs: DocsContent = {
  meta: {
    title: '文件',
    description:
      '安裝並設定 CloudCC，使用對話、終端機、檔案和 Git，從手機或你自己的網域連線，並在 macOS、Windows 和 Linux 上以背景服務執行。',
  },
  eyebrow: '說明文件',
  title: 'CloudCC 文件',
  onThisPage: '本頁內容',
  backHome: '回到首頁',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC 是在你自己電腦上、與 Claude Code 並肩執行的小型伺服器。它會讀取你所有的 Claude Code 資料夾（<code>~/.claude</code>、<code>~/.claude-work</code>…），把工作階段整理成專案和對話，並提供完整的網頁 App：對話、終端機、檔案和 Git。你可以在瀏覽器、桌面 App 或手機上開啟它。你的程式碼和對話都留在你的電腦上：沒有 CloudCC 帳號，中間也沒有 CloudCC 伺服器。
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        執行 CloudCC 的電腦上必須<strong>已安裝並登入</strong> <a href={CLAUDE_CODE_DOCS}>Claude Code</a>（在終端機執行一次 <code>claude</code>）。接著選擇一種方式安裝 CloudCC。
      </p>
      <h3>桌面 App（建議）</h3>
      <p>
        從<a href="/download/">下載頁面</a>下載 macOS、Windows 或 Linux 版 App。它會安裝所需的一切，包括 CloudCC 本身，所以不需要 Node.js。請參閱<a href="#desktop">桌面 App</a>。
      </p>
      <h3>在終端機使用 npx</h3>
      <NpxBlock />
      <p>
        需要 Node.js 22 或更新版本。CloudCC 會啟動、找到你的 Claude 資料夾，並在瀏覽器中開啟設定頁面。若要改為全域安裝：
      </p>
      <GlobalInstallBlock />
      <h3>安裝指令碼</h3>
      <p>macOS 和 Linux：檢查 Node.js 22 以上版本，用 npm 安裝 CloudCC，然後啟動它。</p>
      <CurlBlock />
      <p>Windows（PowerShell）：若缺少 Node.js，會用 winget 安裝，再安裝 CloudCC。CloudCC 本身不需要系統管理員權限。</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>第一次啟動時會印出一個<strong>一次性設定連結</strong>，並在瀏覽器中開啟：</p>
      <FirstRunBlock />
      <p>
        連結中的權杖確保網路上的其他人無法搶在你之前取得 CloudCC。連結不見了？執行 <code>cloudcc setup</code>。在沒有螢幕的電腦上（例如透過 SSH），可以經由 SSH 通道從另一台裝置開啟連結：
      </p>
      <SshTunnelBlock />
      <p>設定大約需要兩分鐘：</p>
      <ol>
        <li>
          <strong>帳號。</strong>使用者名稱，以及至少 6 個字元、包含字母、數字和符號的密碼。不能是常見密碼，也不能是你的使用者名稱。密碼以 Argon2id 雜湊儲存。
        </li>
        <li>
          <strong>安全性</strong>（選用）。新增通行密鑰（Face ID、Touch ID、Windows Hello 或安全金鑰），以及／或來自驗證器 App（例如 1Password、Google Authenticator 或 Authy）的雙重驗證碼。開啟雙重驗證後會得到一次性的復原碼：請妥善保存。你也可以之後在設定中完成。
        </li>
        <li>
          <strong>Claude 設定檔。</strong>每個含有工作階段的 <code>.claude*</code> 資料夾就是一個 Claude 帳號。選擇要顯示哪些、為它們命名，並選出預設設定檔。只有一個設定檔時，設定檔切換器會隱藏。
        </li>
        <li>
          <strong>Git 帳號。</strong>CloudCC 會顯示找到的本機 Git 身分，以及 GitHub 或 GitLab CLI 登入（<code>gh</code>、<code>glab</code>），讓你可以從任何地方 push、pull 和開啟 pull request。
        </li>
        <li>
          <strong>持續運作。</strong>登入時啟動 CloudCC（會為你的系統安裝合適的服務，不需要系統管理員密碼）、Claude 工作時讓電腦保持喚醒，並開放區域網路存取。
        </li>
        <li>
          <strong>桌面 App</strong>（選用，在桌面瀏覽器中顯示）。App 的下載連結，App 會連線到同一個 CloudCC。
        </li>
        <li>
          <strong>完成。</strong>用手機掃描 QR 碼，即可在手機上開啟 CloudCC。
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>密碼：</strong>用你的使用者名稱和密碼登入。</li>
        <li>
          <strong>雙重驗證：</strong>如果已開啟，CloudCC 接著會要求輸入驗證器 App 中的 6 位數驗證碼。也可以改用復原碼，每組只能用一次。
        </li>
        <li>
          <strong>通行密鑰：</strong>選擇<strong>使用通行密鑰登入</strong>。瀏覽器只允許在 <code>https://</code> 網址和 <code>localhost</code> 上使用通行密鑰，而且通行密鑰屬於建立它的網址，所以請為你使用的每個網址各新增一個（例如你的 Tailscale 網址和你自己的網域）。在一般的 <code>http://</code> 區域網路網址上，請使用密碼。
        </li>
        <li>
          <strong>在桌面 App 中：</strong>App 視窗無法使用系統的通行密鑰，所以<strong>使用通行密鑰登入</strong>會開啟你的預設瀏覽器，你在那裡確認後，瀏覽器會把一次性代碼交回 App（有效期 2 分鐘）。瀏覽器本身維持未登入狀態。請從瀏覽器新增通行密鑰。
        </li>
      </ul>
      <p>
        每台裝置都有自己的 30 天工作階段。在<strong>設定 › 安全性</strong>中查看並登出裝置。忘記密碼？在電腦上執行 <code>cloudcc reset-password</code>。
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>首頁</strong>顯示目前正在執行的內容（等待你回應的工作階段會被標示出來）、最近的專案和最近的對話。<strong>專案</strong>、<strong>對話</strong>和<strong>執行中</strong>各有自己的頁面，<strong>Cmd/Ctrl+K</strong> 可以搜尋所有內容。
      </p>
      <ul>
        <li>
          <strong>專案</strong>是看起來像程式碼的資料夾：<code>.git</code>、<code>package.json</code>、<code>pyproject.toml</code>、<code>Cargo.toml</code>、<code>go.mod</code>、<code>CLAUDE.md</code> 等等。Claude Code worktree 中的工作階段會歸到它們的主專案下。任何專案都可以釘選、重新命名或重新分類。
        </li>
        <li><strong>對話</strong>是在其他任何地方開始的工作階段（你的家目錄、下載項目、暫存資料夾）。</li>
        <li>
          <strong>執行中</strong>列出在 CloudCC 中啟動的工作階段、在同一台電腦的終端機或 IDE 中執行的工作階段，以及正在執行指令的終端機。
        </li>
      </ul>
      <h3>新增專案</h3>
      <ul>
        <li><strong>開啟資料夾</strong>：瀏覽到電腦上的資料夾，或貼上路徑，例如 <code>~/code/app</code>。</li>
        <li>
          <strong>複製儲存庫：</strong>從你的 GitHub 儲存庫中挑選一個（透過 GitHub CLI，需先執行 <code>gh auth login</code>），或貼上任何 git 網址，https 或 ssh 皆可。
        </li>
        <li><strong>新專案：</strong>一個空資料夾，可選擇加上 <code>git init</code> 和 README。</li>
      </ul>
      <p>
        新專案和複製的儲存庫會放在<strong>專案資料夾</strong>中，你可以在設定中變更。在工作階段中，頂端的列可以在<strong>對話</strong>、<strong>終端機</strong>、<strong>檔案</strong>和 <strong>Git</strong> 之間切換。
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        對話的外觀就像 VS Code 的 Claude Code 擴充功能。每個 Claude 回合都以安靜的工具列時間軸呈現，附有可以展開的差異。你在這裡開始的工作階段都是一般的 Claude Code 工作階段，所以也會出現在 CLI 和你的 IDE 中。
      </p>
      <h3>訊息框</h3>
      <ul>
        <li>
          <strong>模型：</strong><strong>預設</strong>讓 Claude Code 選擇模型，或選擇 Opus、Fable、Sonnet、Haiku 及更多模型。同一個選單中有<strong>思考強度</strong>滑桿（Low 到 Max）和 <strong>Ultracode</strong>，讓 Claude 規劃工作並交由子代理執行（限支援的模型）。
        </li>
        <li>
          <strong>模式：</strong><strong>手動</strong>在編輯和執行指令前詢問，<strong>接受編輯</strong>不詢問直接編輯專案檔案，<strong>規劃</strong>先探索並在變更任何內容前提出計畫，<strong>自動</strong>執行它判斷為低風險的動作並封鎖其餘動作。點選模式或按 <strong>Shift+Tab</strong> 即可切換。
        </li>
        <li>
          <strong><code>/</code> 選單：</strong>指令和 Skill，專案自己的 Skill 排在最前面，另有附加檔案、壓縮對話、匯出為 Markdown、用量等等。
        </li>
        <li><strong><code>@</code> 提及：</strong>輸入 <code>@</code> 來提及專案中的檔案。</li>
        <li><strong>附件：</strong>附加檔案，或貼上和拖放圖片。</li>
        <li>
          <strong>語音聽寫：</strong>點選麥克風即可聽寫。在設定中選擇 Claude Code 自己的聽寫或瀏覽器的聽寫。瀏覽器只允許在 <code>https://</code> 或執行 CloudCC 的電腦上使用麥克風。
        </li>
        <li>Claude 工作時你可以繼續輸入：訊息會排入佇列。工作階段的情境用量會顯示在訊息框旁邊。</li>
      </ul>
      <h3>問題與核准</h3>
      <p>
        Claude 提問時，問題會固定在訊息框上方：選擇一個或多個答案、輸入你自己的答案，或加上備註。工具核准提供<strong>允許</strong>、<strong>一律允許</strong>或<strong>拒絕</strong>。你的 Claude Code <code>settings.json</code> 中的權限規則仍然適用。
      </p>
      <h3>代理地圖與面板</h3>
      <p>
        <strong>代理地圖</strong>即時顯示每個子代理：正在做什麼、花了多久和使用的 token，還有 Claude 的工作清單。其他面板顯示方案用量、工作階段狀態和專案的 <code>CLAUDE.md</code>。
      </p>
      <h3>提示訊息</h3>
      <p>
        對話中的提示訊息會說明限制（5 小時或每週限制即將達到或已達到，以及何時重設）、錯誤（Claude Code 未登入、過載、帳單問題），以及回合停止的原因。如果某個工作階段正在電腦上的其他 App 中開啟，你可以在這裡追蹤它；傳送訊息就會從 CloudCC 繼續該工作階段。
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        每個專案都有自己的終端機：在伺服器上執行的真正 shell（PTY）。你在每台裝置上都會看到相同的分頁，關閉頁面後它們仍會繼續執行。可以開啟新的終端機、在某個資料夾中開啟終端機，或開啟 Claude Code CLI。
      </p>
      <p>
        <strong>在 CLI 中開啟這個對話</strong>會在終端機分頁中繼續目前的對話。Claude 在那裡執行時，網頁對話為唯讀，並顯示<strong>前往終端機</strong>列；當你在終端機中離開 Claude 後，就能再次編輯。
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        瀏覽專案的檔案，並以語法醒目提示編輯（<strong>Cmd/Ctrl+S</strong> 儲存）。可以上傳、下載、重新命名和刪除。檔案管理員只會開啟專案內的路徑，符號連結也包括在內。
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        查看變更和差異、暫存檔案，並用你自己寫或由 Claude 幫你寫的訊息提交。切換和建立分支、pull、push、閱讀歷史記錄，以及開啟 pull request。CloudCC 會使用電腦上已有的 Git 身分和 <code>gh</code> 或 <code>glab</code> 登入。
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        <strong>Plugin</strong> 頁面管理每個 Claude 設定檔可以使用的內容：已安裝的 Plugin、Marketplace 及其目錄、Skill，以及 MCP 連接器和它們的狀態。可以全域開啟，或只為單一專案開啟。新增自訂連接器、編輯 Skill，或以 zip 上傳 Skill。安裝 Plugin 或新增會在你電腦上執行程式碼的連接器時，一定會先請你確認。
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        對話可以使用 <strong>Claude in Chrome</strong> 在你的瀏覽器中工作，並發布 <strong>Claude Artifact</strong>（你 claude.ai 帳號中的頁面、投影片和白板），就像在 CLI 和 VS Code 擴充功能中一樣。在<strong>設定 › Claude 設定檔</strong>中為每個設定檔分別開啟或關閉。除非你在這裡設定，否則 Claude in Chrome 會沿用 Claude Code 自己的設定。
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        每個 <code>~/.claude*</code> 資料夾都是一個設定檔，每個新的工作階段都以你選擇的設定檔執行。<strong>帳號與用量</strong>顯示每個方案的限制（5 小時和每週），數字與 Claude Code 中的 <code>/usage</code> 相同。若要新增第二個帳號，請用另一個設定資料夾登入 Claude Code 一次：
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        當 Claude 需要核准、提出問題、完成或因錯誤停止時，CloudCC 會通知你；也可以選擇在子代理完成、長時間執行的終端機指令結束或用量接近限制時通知。在<strong>設定 › 通知</strong>中選擇事件，並從那裡傳送測試通知。
      </p>
      <ul>
        <li><strong>App 內：</strong>快顯通知、分頁標題中的未讀數量，以及網站圖示上的圓點。</li>
        <li><strong>瀏覽器中：</strong>頁面隱藏時顯示系統通知。</li>
        <li>
          <strong>Web Push：</strong>從你的電腦傳送到手機，即使手機上的 CloudCC 已關閉。需要 HTTPS，在 iPhone 和 iPad 上需使用已加入主畫面的 App。
        </li>
        <li><strong>桌面 App：</strong>原生通知，視窗隱藏時也會顯示。</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>遠端存取：</strong>區域網路、Tailscale、自訂網域或你自己的代理伺服器。</li>
        <li><strong>安全性：</strong>密碼、通行密鑰、雙重驗證和已登入的裝置。</li>
        <li><strong>通知：</strong>事件和裝置。</li>
        <li><strong>Claude 設定檔：</strong>名稱、預設設定檔、Claude in Chrome 和 Artifact。</li>
        <li><strong>Git 帳號</strong>和<strong>專案資料夾</strong>。</li>
        <li><strong>持續運作：</strong>登入時啟動，並讓電腦保持喚醒。</li>
        <li><strong>外觀：</strong>石墨、石板、鋅或淺色主題、強調色、介面大小和對話寬度。</li>
        <li><strong>語言</strong>和<strong>聽寫</strong>。</li>
      </ul>
      <p>
        CloudCC 的 App、本網站和 CLI 支援 11 種語言：英文、葡萄牙文（葡萄牙和巴西）、西班牙文、法文、德文、義大利文、日文、韓文、繁體中文和印尼文。
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        macOS、Windows 和 Linux 的桌面 App 是在背景服務之上的原生視窗和系統匣（選單列）圖示。它從不執行第二個伺服器。請從<a href="/download/">下載頁面</a>取得。
      </p>
      <h3>這台電腦或另一台電腦</h3>
      <p>第一次啟動時會詢問 CloudCC 在哪裡執行，並記住你的選擇。之後可以從 App 選單或系統匣中的<strong>切換連線…</strong>變更。</p>
      <ul>
        <li>
          <strong>使用這台電腦。</strong>如果還沒有 CloudCC，App 會用內建的 CloudCC 安裝背景服務，並在視窗中開啟設定。如果已經用 npm 安裝了 CloudCC，App 會找到正在執行的服務並連線，在切換到 App 內較新的版本前會先詢問你。
        </li>
        <li>
          <strong>連線到另一台電腦。</strong>輸入在其他地方執行的 CloudCC 網址（Tailscale 網址、你自己的網域，或區域網路網址，例如 <code>http://192.168.1.64:4317</code>）。App 會檢查那裡是否有 CloudCC 回應，在透過網際網路使用一般 <code>http://</code> 前發出警告，然後你就像在瀏覽器中一樣登入。這台電腦上不會安裝任何東西。最近使用的網址會保留下來，一鍵即可再次使用。
        </li>
      </ul>
      <h3>系統匣與視窗</h3>
      <p>
        <strong>關閉視窗</strong>後 App 會留在系統匣中，服務也繼續執行，所以你的手機仍然可以連到這台電腦。系統匣會顯示執行中的對話和等待中的核准，並讓你暫停或繼續背景服務、登入時打開、檢查更新、結束 App，或停止服務並結束。通知是原生的，點選通知就會把視窗帶回來。
      </p>
      <h3>更新</h3>
      <p>
        App 會檢查 GitHub Releases。Windows 和 Linux AppImage 會就地更新。在 macOS 上，App 會在有新版本時通知你並開啟下載頁面。更新後服務會繼續運作。
      </p>
      <h3>首次啟動</h3>
      <p>目前的版本尚未簽署，所以系統在開啟 App 前會詢問一次：</p>
      <ul>
        <li>
          <strong>macOS：</strong>在「應用程式」中按右鍵點選 CloudCC ›「打開」，然後再按一次「打開」。或先嘗試打開它，再前往「系統設定」›「隱私權與安全性」›「強制打開」。或執行：
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows：</strong>如果 SmartScreen 顯示「Windows 已保護您的電腦」，請點選「其他資訊」›「仍要執行」。</li>
        <li><strong>Linux：</strong>將 AppImage 設為可執行並執行它，或安裝 deb：</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        App Store 上沒有 App：CloudCC 是漸進式網頁 App（PWA）。在手機上開啟你的 CloudCC 網址並加入主畫面，就能得到圖示和全螢幕 App。
      </p>
      <ul>
        <li><strong>iPhone 和 iPad：</strong>在 Safari 中點選「分享」，再點選「加入主畫面」。</li>
        <li><strong>Android：</strong>在 Chrome 中開啟選單，再點選「安裝應用程式」。</li>
      </ul>
      <p>
        透過一般 <code>http://</code>（例如區域網路網址）時，iPhone 和 iPad 仍然可以安裝 App，但通知、通行密鑰和麥克風需要 HTTPS，而 Android Chrome 只會新增瀏覽器捷徑。請使用 <a href="#remote">Tailscale 或自訂網域</a>來取得 HTTPS。
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC 一律監聽 <code>127.0.0.1</code>。在<strong>設定 › 遠端存取</strong>中選擇其他連線方式：
      </p>
      <table>
        <thead><tr><th>選項</th><th>你需要</th><th>適合</th></tr></thead>
        <tbody>
          <tr><td>區域網路</td><td>不需要任何東西</td><td>連在同一個 Wi-Fi 的手機（QR 碼）</td></tr>
          <tr><td>Tailscale</td><td>每台裝置上的 Tailscale App</td><td>私人 HTTPS 存取，不需要網域</td></tr>
          <tr><td>自訂網域（Cloudflare Tunnel）</td><td>使用 Cloudflare DNS 的網域</td><td>從任何瀏覽器使用你自己的網址，不需開放連接埠</td></tr>
          <tr><td>進階</td><td>你自己的反向代理</td><td>現有的 VPS、Caddy、nginx</td></tr>
        </tbody>
      </table>
      <h3>區域網路</h3>
      <p>
        開啟<strong>區域網路</strong>後，CloudCC 也會監聽你的區域網路位址（例如 <code>http://192.168.1.42:4317</code>）。用手機掃描 QR 碼即可。開啟或關閉時，localhost 都會持續運作。
      </p>
      <h3>Tailscale</h3>
      <p>
        在電腦和手機上安裝 <a href={TAILSCALE_DOWNLOAD}>Tailscale</a>，兩者都用同一個帳號登入，然後選擇 <strong>Tailscale</strong>。CloudCC 會執行 <code>tailscale serve</code>，並提供一個像 <code>https://my-pc.tail1234.ts.net</code> 這樣、只有你的裝置能連上的 HTTPS 網址。
      </p>
      <h3>使用 Cloudflare Tunnel 的自訂網域（引導式）</h3>
      <ol>
        <li>
          安裝 <code>cloudflared</code>（在 Linux 上請使用 <a href={CLOUDFLARED_LINUX}>Linux 套件</a>）：
          <CloudflaredBlock />
        </li>
        <li>
          你網域的 DNS 必須託管在 Cloudflare（免費方案即可）。網域仍在原本的註冊商註冊，你只需要變更它的名稱伺服器。請確認你的網站和電子郵件記錄都已轉移過來。
        </li>
        <li>
          在 CloudCC 中選擇<strong>自訂網域</strong>，登入 Cloudflare，挑選網域並輸入主機名稱，例如 <code>claude.example.com</code>。
        </li>
      </ol>
      <p>CloudCC 會建立通道和 DNS 記錄，並讓通道持續執行，重新啟動後也一樣。不會在你的路由器上開放任何連接埠。</p>
      <h3>進階：使用你自己的代理伺服器</h3>
      <p>將任何反向代理指向本機連接埠，並把它的網址輸入為<strong>公開網址</strong>。使用 Caddy 的範例：</p>
      <CaddyBlock />
      <p>請確認代理伺服器會轉送 WebSocket：對話和終端機都需要它（Caddy 和較新版本的 nginx 都支援）。</p>
      <p>
        <strong>注意：</strong>將 CloudCC 公開到網際網路會讓它的登入頁面公開。請使用強密碼，並新增通行密鑰或雙重驗證。
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC 可以在你登入時啟動，並在停止時重新啟動。設定流程會提供這個選項，或執行 <code>cloudcc service install</code>。它<strong>只為你的使用者</strong>安裝，所以從不需要系統管理員密碼。
      </p>
      <table>
        <thead><tr><th>系統</th><th>啟動方式</th><th>保持喚醒方式</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>登入時執行的工作排程器工作 <code>CloudCC</code>（隱藏視窗）</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>systemd 使用者單元 <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        如果你是用 <code>npx</code> 啟動 CloudCC，安裝服務時會先全域安裝 CloudCC，讓服務不依賴 npm 的暫存快取。保持電腦喚醒可以在設定中關閉。
      </p>
      <h3>重新啟動之後</h3>
      <p>
        重新啟動 CloudCC（或電腦）會關閉在其中執行的對話和終端機。回合進行到一半的對話會顯示 Claude 停止的原因和<strong>繼續</strong>按鈕；傳送訊息到因重新啟動而關閉的對話時，會恢復該工作階段，而不會失敗。
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>指令</th><th>功能</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>啟動 CloudCC（等同 <code>cloudcc start</code>）。如果已在該連接埠上執行，就直接開啟。</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>在指定連接埠（預設 4317）和位址（預設 <code>127.0.0.1</code>，開啟區域網路存取時為 <code>0.0.0.0</code>）上啟動，可選擇不開啟瀏覽器。</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>印出（並開啟）一次性設定連結。</td></tr>
          <tr><td><code>cloudcc status</code></td><td>顯示 CloudCC 是否正在執行。</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>安裝並啟動背景服務。</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>移除背景服務。</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>顯示服務的狀態。</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>啟動背景服務。</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>停止服務（下次登入時會再次啟動）。</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>設定新密碼。同時會關閉雙重驗證並登出所有裝置。</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>顯示指令的說明。</td></tr>
        </tbody>
      </table>
      <h3>全域選項</h3>
      <table>
        <thead><tr><th>選項</th><th>功能</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>訊息語言：<code>en</code>、<code>pt-PT</code>、<code>pt-BR</code>、<code>es</code>、<code>fr</code>、<code>de</code>、<code>it</code>、<code>ja</code>、<code>ko</code>、<code>zh-TW</code>、<code>id</code>。</td></tr>
          <tr><td><code>-v, --version</code></td><td>印出版本。</td></tr>
          <tr><td><code>-h, --help</code></td><td>顯示說明。</td></tr>
        </tbody>
      </table>
      <p>
        沒有指定 <code>--lang</code> 時，CLI 會依序使用 <code>CLOUDCC_LANG</code>、<code>LC_ALL</code>、<code>LC_MESSAGES</code>、<code>LANG</code> 和系統地區設定。
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC 將自己的資料保存在 <code>~/.cloudcc</code>（或 <code>CLOUDCC_HOME</code>）中：</p>
      <table>
        <thead><tr><th>路徑</th><th>內容</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>帳號（Argon2 雜湊）、通行密鑰、裝置工作階段、設定檔、已儲存的專案和遠端存取設定。只有你可以讀取。</td></tr>
          <tr><td><code>meta.json</code></td><td>釘選、重新命名的工作階段和專案覆寫設定。</td></tr>
          <tr><td><code>notifications.json</code></td><td>通知設定、Web Push 訂閱和 VAPID 金鑰。</td></tr>
          <tr><td><code>interrupted.json</code></td><td>回合進行中被重新啟動中斷的對話。</td></tr>
          <tr><td><code>icons/</code></td><td>快取的 Plugin 和連接器圖示。</td></tr>
          <tr><td><code>desktop-token</code></td><td>桌面 App 用來讀取系統匣狀態的權杖。</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>背景服務的輸出。</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC 只<strong>讀取</strong> Claude Code 的工作階段檔案，從不編輯它們；釘選和名稱存放在 <code>meta.json</code> 中。
      </p>
      <h3>環境變數</h3>
      <table>
        <thead><tr><th>變數</th><th>預設值</th><th>說明</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>CloudCC 儲存資料的位置。</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>你的家目錄</td><td>掃描 <code>.claude*</code> 設定檔的資料夾。</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>系統地區設定</td><td>CLI 的語言。</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Agent SDK 內建</td><td>用於 Plugin 指令的 Claude Code 執行檔路徑。</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>未設定</td><td>在這次執行中拒絕安裝、啟動或停止背景服務。</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>未設定</td><td>印出伺服器錯誤、通知錯誤和 Claude 的 stderr。</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC 會給登入的人一個在你電腦上的終端機。它的設計充分考量了這一點：</p>
      <ul>
        <li><strong>預設只限 localhost。</strong>區域網路和遠端存取都需要你主動開啟。</li>
        <li><strong>一次性設定連結：</strong>只有看得到你終端機的人才能建立帳號。</li>
        <li><strong>密碼：</strong>至少 6 個字元，包含字母、數字和符號，會比對常見密碼和你的使用者名稱，並以 Argon2id 雜湊。</li>
        <li><strong>通行密鑰</strong>（WebAuthn）和搭配任何 TOTP App 的<strong>雙重驗證</strong>，另有一次性復原碼。</li>
        <li><strong>鎖定：</strong>登入失敗 5 次（密碼或通行密鑰）會鎖定登入 15 分鐘。</li>
        <li><strong>裝置工作階段：</strong>30 天的 HttpOnly、SameSite Cookie，列在設定中，可逐一撤銷。變更密碼會登出所有其他裝置。</li>
        <li><strong>跨網站防護：</strong>會改變狀態的請求和 WebSocket 必須來自 CloudCC 頁面本身。</li>
        <li><strong>檔案留在專案內：</strong>檔案管理員會拒絕專案外的路徑，符號連結也包括在內。</li>
        <li><strong>程式碼只在你同意時執行：</strong>安裝 Plugin 或新增 stdio MCP 伺服器前都會先要求確認。</li>
        <li><strong>Claude 的權限仍然適用：</strong>模式和你 <code>settings.json</code> 中的規則與在 CLI 中一樣運作；核准只是改在瀏覽器中顯示。</li>
      </ul>
      <p>發現漏洞了嗎？請參閱 <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>。</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>瀏覽器沒有開啟</h3>
      <p>複製終端機中印出的連結。連結不見了？執行 <code>cloudcc setup</code>。</p>
      <h3>連接埠 4317 已被使用</h3>
      <p>
        執行 <code>cloudcc start --port 4318</code>。如果 CloudCC 本身已在執行（例如以服務形式），<code>cloudcc</code> 會直接開啟它。<code>cloudcc service status</code> 會顯示已安裝和正在執行的項目。
      </p>
      <h3>我忘記密碼或弄丟了手機</h3>
      <p>在電腦上執行 <code>cloudcc reset-password</code>。這也會關閉雙重驗證並登出所有裝置。</p>
      <h3>對話中出現「Claude Code 尚未登入」或驗證錯誤</h3>
      <p>
        CloudCC 使用你現有的 Claude Code 登入。在終端機執行 <code>claude</code> 並登入（或使用 <code>/login</code>）。若是第二個設定檔，請執行一次 <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> 並在那裡登入。
      </p>
      <h3>手機無法連到區域網路網址</h3>
      <p>在設定中開啟區域網路，確認兩台裝置連在同一個 Wi-Fi，並在防火牆中允許 Node.js（或 CloudCC App）。</p>
      <h3>手機收不到通知</h3>
      <p>Web Push 需要 HTTPS（Tailscale 或自訂網域）。在 iPhone 和 iPad 上，只有已加入主畫面的 App 才能收到。從「設定 › 通知」傳送測試通知。</p>
      <h3>麥克風被封鎖</h3>
      <p>瀏覽器只允許在 <code>https://</code> 網址或 <code>localhost</code> 上使用麥克風。請使用 Tailscale 或自訂網域，或直接在那台電腦上開啟 CloudCC。</p>
      <h3>在 macOS 上無法開啟終端機</h3>
      <p>用 <code>npm i -g cloudcc</code> 重新安裝；CloudCC 啟動時會修復終端機輔助程式的權限。</p>
      <h3>Linux 重新開機後服務沒有啟動</h3>
      <p>Lingering 能讓使用者服務在沒有開啟工作階段時繼續執行。執行 <code>loginctl enable-linger $USER</code>（可能會要求輸入一次密碼）。</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>這是 Anthropic 的官方產品嗎？</h3>
      <p>
        不是。CloudCC 是社群專案，與 Anthropic 沒有關聯。它使用官方的 Claude Agent SDK 和你自己的 Claude Code 登入。
      </p>
      <h3>需要付費嗎？</h3>
      <p>CloudCC 免費且開放原始碼。你的 Claude 用量照常由你的 Claude 方案或 API 金鑰計費。</p>
      <h3>我的程式碼會經過 CloudCC 伺服器嗎？</h3>
      <p>
        不會。CloudCC 在你的電腦上執行。只有 Claude Code 原本就會傳給 Anthropic 的內容會離開你的電腦。使用 Cloudflare 或 Tailscale 時，流量會經過你自己在他們網路上的帳號並加密傳輸，中間沒有任何 CloudCC 服務。
      </p>
      <h3>可以搭配多個 Claude 帳號使用嗎？</h3>
      <p>可以。每個 <code>~/.claude*</code> 資料夾都是一個設定檔，每個新的工作階段都以你選擇的設定檔執行，用量頁面會顯示每個方案的限制。</p>
      <h3>我需要桌面 App 嗎？</h3>
      <p>不需要。<code>npx cloudcc</code> 會在瀏覽器中提供相同的 CloudCC。App 額外提供視窗、系統匣圖示和原生通知，而且不需要 Node.js 就能安裝。</p>
      <h3>要在哪裡回報錯誤？</h3>
      <p>在 <a href={`${GITHUB}/issues`}>GitHub</a> 上開啟 issue。</p>
    </>
  ),
};

export default docs;
