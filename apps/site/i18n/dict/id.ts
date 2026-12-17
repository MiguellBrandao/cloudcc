import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · cloud pribadi kamu untuk Claude Code',
    description:
      'Antarmuka web open source untuk Claude Code yang berjalan di komputermu. Buka proyek, chat, sesi live, shell, file, dan Git dari ponsel, laptop, atau domain milikmu sendiri. Cukup satu perintah: npx cloudcc.',
    keywords: ['Claude Code', 'UI web Claude Code', 'Claude Code di ponsel', 'Claude Code jarak jauh', 'self-hosted', 'agen coding AI', 'terminal', 'cloudcc'],
  },
  nav: {
    features: 'Fitur',
    how: 'Cara kerja',
    remote: 'Akses jarak jauh',
    docs: 'Dokumentasi',
    star: 'Beri bintang di GitHub',
    openMenu: 'Buka menu',
    closeMenu: 'Tutup menu',
    main: 'Utama',
    mobile: 'Seluler',
    language: 'Bahasa',
  },
  install: {
    label: 'Cara instal',
    npxHint: 'Butuh Node.js 22 atau lebih baru. Browser terbuka otomatis saat sudah siap.',
    curlHint: 'Mengecek Node.js, lalu menginstal dan menjalankan CloudCC.',
    psHint: 'PowerShell. Tidak perlu hak admin.',
    copy: 'Salin',
    copied: 'Tersalin',
    copyCommand: 'Salin perintah',
  },
  hero: {
    badge: 'Open source · untuk Claude Code · macOS, Windows & Linux',
    title1: 'Cloud pribadi kamu',
    title2: 'untuk Claude Code.',
    lead: 'Berjalan di komputermu. Buka proyek, chat, dan sesi live dari ponsel, laptop, atau domain milikmu sendiri.',
    docs: 'Baca dokumentasi',
  },
  mock: {
    projects: 'Proyek',
    running: 'Berjalan',
    task: 'Kode kupon saat checkout',
    user: 'Tambahkan kode kupon di checkout. Untuk sekarang cukup diskon persen.',
    claude: 'Saya akan menerapkan diskon ke setiap item lalu menjalankan tes.',
    passed: '8 lulus',
    composer: 'Tanya Claude… / untuk perintah, @ untuk file',
  },
  features: {
    eyebrow: 'Fitur',
    title: 'Semua yang bisa dilakukan Claude Code. Kini di browser.',
    chat: ['Chat lengkap', 'Model, tingkat penalaran, mode Auto, Plan, Accept edits, dan Manual. Lampiran, perintah slash, pemakaian token.'],
    shell: ['Shell sungguhan', 'Claude CLI di terminal sungguhan, dengan tab dan baris tombol untuk keyboard ponsel.'],
    projects: ['Proyek dan chat', 'Membaca semua folder .claude milikmu dan otomatis memisahkan proyek dari chat lepas.'],
    files: ['Pengelola file', 'Jelajahi, edit, unggah, dan unduh file di proyek mana pun.'],
    git: ['Kontrol versi', 'Diff, commit, branch, push, dan pull dengan akun GitHub atau GitLab kamu.'],
    phone: ['Dirancang untuk ponsel', 'Bisa dipasang sebagai aplikasi, jadi menyetujui perintah dari sofa cukup sekali ketuk.'],
  },
  how: {
    eyebrow: 'Cara kerja',
    title: 'Satu perintah. Setelah itu, lupakan saja.',
    run: {
      title: '1. Jalankan',
      body: 'Menemukan folder Claude kamu dan membuka halaman penyiapan di browser dengan sendirinya.',
      found: '2 profil · 34 proyek',
      listening: 'Berjalan di localhost:4317',
      opening: 'Membuka browser…',
    },
    setup: {
      title: '2. Siapkan di browser',
      body: 'Wizard singkat: akun, profil Claude, Git, dan akses jarak jauh.',
      account: 'Akun dan kata sandi',
      github: 'GitHub terhubung',
      twoFactor: 'Autentikasi dua faktor (opsional)',
    },
    always: {
      title: '3. Selalu aktif',
      body: 'Terdaftar sebagai layanan latar belakang bawaan di macOS, Windows, atau Linux.',
      login: 'Mulai saat kamu login',
    },
  },
  remote: {
    eyebrow: 'Akses jarak jauh',
    title: 'Tanpa port terbuka. Pakai domain sendiri.',
    lead: 'Pilih cara menjangkau komputermu. CloudCC mengurus tunnel, sertifikat, dan login.',
    lan: ['Jaringan lokal', 'Wi-Fi yang sama, pindai kode QR'],
    tailscale: ['Tailscale', 'Jaringan pribadi untuk perangkatmu, tanpa domain'],
    domain: ['Domain sendiri', 'Cloudflare Tunnel dengan domainmu, HTTPS otomatis'],
    proxy: ['Lanjutan: proxy milikmu sendiri', 'Caddy, nginx, VPS… arahkan ke port lokal'],
    free: 'gratis',
    recommended: 'disarankan',
    manual: 'manual',
  },
  cta: {
    title: 'Siap dipakai dalam 30 detik.',
    docs: 'Baca dokumentasi',
  },
  footer: {
    legal: '© 2026 CloudCC · Lisensi MIT · Proyek komunitas, tidak berafiliasi dengan Anthropic.',
    docs: 'Dokumentasi',
    changelog: 'Catatan rilis',
  },
};

export default dict;
