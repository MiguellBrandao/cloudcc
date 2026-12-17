import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · 專屬於你的 Claude Code 雲端',
    description:
      '在你自己的電腦上執行的 Claude Code 開源網頁介面。用手機、筆電或你自己的網域開啟專案、對話、執行中的工作階段、終端機、檔案和 Git。只要一個指令：npx cloudcc。',
    keywords: ['Claude Code', 'Claude Code 網頁介面', 'Claude Code 手機', '遠端 Claude Code', '自架', 'AI 程式設計代理', '終端機', 'cloudcc'],
  },
  nav: {
    features: '功能',
    how: '運作方式',
    remote: '遠端存取',
    docs: '文件',
    star: '在 GitHub 上給星',
    openMenu: '開啟選單',
    closeMenu: '關閉選單',
    main: '主選單',
    mobile: '行動版',
    language: '語言',
  },
  install: {
    label: '安裝方式',
    npxHint: '需要 Node.js 22 以上。準備好後會自動開啟瀏覽器。',
    curlHint: '先檢查 Node.js，再安裝並啟動 CloudCC。',
    psHint: 'PowerShell。不需要系統管理員權限。',
    copy: '複製',
    copied: '已複製',
    copyCommand: '複製指令',
  },
  hero: {
    badge: '開源 · 專為 Claude Code 打造 · macOS、Windows 與 Linux',
    title1: '專屬於你的',
    title2: 'Claude Code 雲端。',
    lead: '在你的電腦上執行。用手機、筆電或你自己的網域，開啟專案、對話和執行中的工作階段。',
    docs: '閱讀文件',
  },
  mock: {
    projects: '專案',
    running: '執行中',
    task: '結帳優惠碼',
    user: '在結帳流程加入優惠碼。目前只要支援百分比折扣。',
    claude: '我會把折扣套用到每個品項，然後執行測試。',
    passed: '8 項通過',
    composer: '詢問 Claude… / 輸入指令，@ 選擇檔案',
  },
  features: {
    eyebrow: '功能',
    title: 'Claude Code 能做的一切，現在都在瀏覽器裡。',
    chat: ['完整的對話', '模型、推理強度，以及 Auto、Plan、Accept edits 和 Manual 模式。附件、斜線指令、Token 用量。'],
    shell: ['真正的終端機', '在真正的終端機裡執行 Claude CLI，有分頁，還有一排專為手機鍵盤設計的按鍵。'],
    projects: ['專案與對話', '讀取你所有的 .claude 資料夾，自動區分專案和零散的對話。'],
    files: ['檔案管理', '在任何專案中瀏覽、編輯、上傳和下載檔案。'],
    git: ['版本控制', '用你的 GitHub 或 GitLab 帳號查看 diff、commit、切換分支、push 和 pull。'],
    phone: ['為手機而設計', '可以安裝成 App，躺在沙發上點一下就能核准指令。'],
  },
  how: {
    eyebrow: '運作方式',
    title: '一個指令，之後就不用再管它。',
    run: {
      title: '1. 執行',
      body: '找到你的 Claude 資料夾，並自動在瀏覽器開啟設定頁面。',
      found: '2 個設定檔 · 34 個專案',
      listening: '正在 localhost:4317 上執行',
      opening: '正在開啟瀏覽器…',
    },
    setup: {
      title: '2. 在瀏覽器中設定',
      body: '簡短的設定精靈：帳號、Claude 設定檔、Git 和遠端存取。',
      account: '帳號與密碼',
      github: '已連結 GitHub',
      twoFactor: '雙重驗證（選用）',
    },
    always: {
      title: '3. 隨時待命',
      body: '在 macOS、Windows 或 Linux 上註冊為原生的背景服務。',
      login: '登入時自動啟動',
    },
  },
  remote: {
    eyebrow: '遠端存取',
    title: '不用開放連接埠，用你自己的網域。',
    lead: '選擇連到電腦的方式。通道、憑證和登入都交給 CloudCC 處理。',
    lan: ['區域網路', '同一個 Wi-Fi，掃描 QR 碼即可'],
    tailscale: ['Tailscale', '為你的裝置建立私人網路，不需要網域'],
    domain: ['自訂網域', '用你的網域搭配 Cloudflare Tunnel，自動 HTTPS'],
    proxy: ['進階：自備反向代理', 'Caddy、nginx、VPS… 指向本機連接埠即可'],
    free: '免費',
    recommended: '推薦',
    manual: '手動',
  },
  cta: {
    title: '30 秒內就能開始使用。',
    docs: '閱讀文件',
  },
  footer: {
    legal: '© 2026 CloudCC · MIT 授權 · 社群專案，與 Anthropic 無關。',
    docs: '文件',
    changelog: '更新紀錄',
  },
};

export default dict;
