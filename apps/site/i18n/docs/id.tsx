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
  start: 'Mulai',
  use: 'Memakai CloudCC',
  anywhere: 'Aplikasi dan akses',
  reference: 'Referensi',
};

const toc: DocsContent['toc'] = {
  install: 'Instalasi',
  'first-run': 'Menjalankan pertama kali',
  'sign-in': 'Masuk',
  home: 'Proyek dan chat',
  chat: 'Chat',
  terminal: 'Terminal',
  files: 'File',
  git: 'Git',
  plugins: 'Plugin, skill, dan konektor',
  'chrome-artifacts': 'Claude in Chrome dan artifact',
  accounts: 'Akun dan penggunaan',
  notifications: 'Notifikasi',
  settings: 'Pengaturan dan bahasa',
  desktop: 'Aplikasi desktop',
  phone: 'Di ponsel',
  remote: 'Akses jarak jauh',
  service: 'Layanan latar belakang',
  cli: 'Referensi CLI',
  config: 'Konfigurasi dan data',
  security: 'Keamanan',
  troubleshooting: 'Pemecahan masalah',
  faq: 'Tanya jawab',
};

const docs: DocsContent = {
  meta: {
    title: 'Dokumentasi',
    description:
      'Instal dan siapkan CloudCC, gunakan chat, terminal, file, dan Git, akses dari ponsel atau domain kamu sendiri, dan jalankan sebagai layanan latar belakang di macOS, Windows, dan Linux.',
  },
  eyebrow: 'Dokumentasi',
  title: 'Dokumentasi CloudCC',
  onThisPage: 'Di halaman ini',
  backHome: 'Kembali ke beranda',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC adalah server kecil yang berjalan di komputer kamu sendiri, berdampingan dengan Claude Code. CloudCC membaca
        semua folder Claude Code kamu (<code>~/.claude</code>, <code>~/.claude-work</code>…), mengelompokkan sesi menjadi
        proyek dan chat, dan memberi kamu aplikasi web lengkap: chat, terminal, file, dan Git. Buka di browser, di aplikasi
        desktop, atau di ponsel. Kode dan percakapan kamu tetap di komputer kamu: tidak ada akun CloudCC dan tidak ada server
        CloudCC di tengahnya.
      </p>

      {/* ───────────── Get started ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        Di komputer yang menjalankan CloudCC, kamu memerlukan{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a> yang <strong>sudah terinstal dan masuk</strong> (jalankan{' '}
        <code>claude</code> sekali di terminal). Lalu pilih salah satu cara untuk menginstal CloudCC.
      </p>
      <h3>Aplikasi desktop (disarankan)</h3>
      <p>
        Unduh aplikasi untuk macOS, Windows, atau Linux dari <a href="/download/">halaman unduhan</a>. Aplikasi ini
        menginstal semua yang dibutuhkan, termasuk CloudCC itu sendiri, jadi kamu tidak memerlukan Node.js. Lihat{' '}
        <a href="#desktop">Aplikasi desktop</a>.
      </p>
      <h3>Dari terminal dengan npx</h3>
      <NpxBlock />
      <p>
        Memerlukan Node.js 22 atau yang lebih baru. CloudCC akan berjalan, menemukan folder Claude kamu, dan membuka halaman
        penyiapan di browser. Untuk menginstalnya secara global:
      </p>
      <GlobalInstallBlock />
      <h3>Skrip instalasi</h3>
      <p>macOS dan Linux: memeriksa Node.js 22+, menginstal CloudCC dengan npm, lalu menjalankannya.</p>
      <CurlBlock />
      <p>Windows (PowerShell): menginstal Node.js dengan winget jika belum ada, lalu CloudCC. CloudCC sendiri tidak memerlukan hak admin.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>Saat pertama kali berjalan, CloudCC mencetak <strong>tautan penyiapan sekali pakai</strong> dan membukanya di browser:</p>
      <FirstRunBlock />
      <p>
        Token di tautan itu memastikan tidak ada orang lain di jaringan kamu yang bisa mengambil alih CloudCC sebelum kamu.
        Tautannya hilang? Jalankan <code>cloudcc setup</code>. Di komputer tanpa layar (misalnya lewat SSH), buka tautan itu
        dari perangkat lain melalui tunnel SSH:
      </p>
      <SshTunnelBlock />
      <p>Penyiapan memakan waktu sekitar dua menit:</p>
      <ol>
        <li>
          <strong>Akun.</strong> Nama pengguna dan kata sandi minimal 6 karakter dengan huruf, angka, dan simbol. Kata sandi
          tidak boleh kata sandi umum atau nama pengguna kamu. Kata sandi disimpan sebagai hash Argon2id.
        </li>
        <li>
          <strong>Keamanan</strong> (opsional). Tambahkan kunci sandi (Face ID, Touch ID, Windows Hello, atau kunci keamanan)
          dan/atau kode dua faktor dari aplikasi autentikator seperti 1Password, Google Authenticator, atau Authy. Dengan dua
          faktor, kamu mendapat kode pemulihan sekali pakai: simpan di tempat yang aman. Kamu juga bisa melakukannya nanti di
          Pengaturan.
        </li>
        <li>
          <strong>Profil Claude.</strong> Setiap folder <code>.claude*</code> yang berisi sesi adalah satu akun Claude. Pilih
          yang ingin ditampilkan, beri nama, dan pilih profil default. Jika hanya ada satu profil, pengalih profil tetap
          tersembunyi.
        </li>
        <li>
          <strong>Akun Git.</strong> CloudCC menampilkan identitas Git lokal dan login CLI GitHub atau GitLab
          (<code>gh</code>, <code>glab</code>) yang ditemukannya, sehingga kamu bisa push, pull, dan membuka pull request dari
          mana saja.
        </li>
        <li>
          <strong>Selalu aktif.</strong> Jalankan CloudCC saat kamu login (layanan yang sesuai untuk sistem kamu diinstal,
          tanpa kata sandi admin), jaga komputer tetap menyala selama Claude bekerja, dan buka akses di jaringan lokal.
        </li>
        <li>
          <strong>Aplikasi desktop</strong> (opsional, ditampilkan di browser desktop). Tautan untuk mengunduh aplikasi, yang
          terhubung ke CloudCC yang sama ini.
        </li>
        <li>
          <strong>Selesai.</strong> Pindai kode QR dengan ponsel kamu untuk membuka CloudCC di sana.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Kata sandi:</strong> masuk dengan nama pengguna dan kata sandi kamu.</li>
        <li>
          <strong>Dua faktor:</strong> jika aktif, CloudCC kemudian meminta kode 6 digit dari aplikasi autentikator kamu. Kode
          pemulihan juga bisa dipakai sebagai gantinya, masing-masing satu kali.
        </li>
        <li>
          <strong>Kunci sandi:</strong> pilih <strong>Masuk dengan kunci sandi</strong>. Browser hanya mengizinkan kunci sandi
          di alamat <code>https://</code> dan di <code>localhost</code>, dan kunci sandi terikat pada alamat tempat ia dibuat,
          jadi tambahkan satu untuk setiap alamat yang kamu pakai (misalnya alamat Tailscale dan domain kamu sendiri). Di
          alamat LAN <code>http://</code> biasa, gunakan kata sandi.
        </li>
        <li>
          <strong>Di aplikasi desktop:</strong> jendela aplikasi tidak bisa memakai kunci sandi sistem, jadi{' '}
          <strong>Masuk dengan kunci sandi</strong> membuka browser default kamu, kamu mengonfirmasi di sana, lalu browser
          mengirim kode sekali pakai kembali ke aplikasi (berlaku 2 menit). Browser itu sendiri tetap tidak masuk. Tambahkan
          kunci sandi baru dari browser.
        </li>
      </ul>
      <p>
        Setiap perangkat mendapat sesinya sendiri selama 30 hari. Lihat dan keluarkan perangkat di{' '}
        <strong>Pengaturan › Keamanan</strong>. Lupa kata sandi? Jalankan <code>cloudcc reset-password</code> di komputer.
      </p>

      {/* ───────────── Using CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Beranda</strong> menampilkan apa yang sedang berjalan (sesi yang menunggu kamu disorot), proyek terbaru, dan
        chat terbaru. <strong>Proyek</strong>, <strong>Chat</strong>, dan <strong>Berjalan</strong> punya halaman sendiri, dan{' '}
        <strong>Cmd/Ctrl+K</strong> mencari di semuanya.
      </p>
      <ul>
        <li>
          <strong>Proyek</strong> adalah folder yang terlihat seperti kode: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code>, dan sejenisnya.
          Sesi di worktree Claude Code dikelompokkan di bawah proyek utamanya. Sematkan, ganti nama, atau klasifikasikan ulang
          proyek mana pun.
        </li>
        <li><strong>Chat</strong> adalah sesi yang dimulai di tempat lain (folder home kamu, Downloads, folder sementara).</li>
        <li>
          <strong>Berjalan</strong> mencantumkan sesi yang dimulai di CloudCC, sesi yang berjalan di terminal atau IDE di
          komputer yang sama, dan terminal yang sedang menjalankan perintah.
        </li>
      </ul>
      <h3>Menambahkan proyek</h3>
      <ul>
        <li><strong>Buka folder</strong> di komputer: telusuri ke folder itu atau tempel jalur seperti <code>~/code/app</code>.</li>
        <li>
          <strong>Clone repositori:</strong> pilih salah satu repositori GitHub kamu (melalui GitHub CLI, setelah{' '}
          <code>gh auth login</code>) atau tempel URL git apa pun, https atau ssh.
        </li>
        <li><strong>Proyek baru:</strong> folder kosong, dengan <code>git init</code> dan README jika kamu mau.</li>
      </ul>
      <p>
        Proyek baru dan hasil clone masuk ke <strong>Folder proyek</strong>, yang bisa kamu ubah di Pengaturan. Di dalam
        sesi, bilah di bagian atas beralih antara <strong>Chat</strong>, <strong>Terminal</strong>, <strong>File</strong>,
        dan <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        Chat ditampilkan seperti ekstensi Claude Code untuk VS Code. Setiap giliran Claude tampil sebagai linimasa baris alat
        yang ringkas, dengan diff yang bisa kamu buka. Sesi yang kamu mulai di sini adalah sesi Claude Code biasa, jadi sesi
        itu juga muncul di CLI dan IDE kamu.
      </p>
      <h3>Kotak pesan</h3>
      <ul>
        <li>
          <strong>Model:</strong> <strong>Default</strong> membiarkan Claude Code memilih model, atau pilih Opus, Fable,
          Sonnet, Haiku, dan model lainnya. Menu yang sama memiliki penggeser <strong>Upaya</strong> (Low sampai Max) dan{' '}
          <strong>Ultracode</strong>, di mana Claude merencanakan pekerjaan dan menjalankan sub-agen untuknya (pada model yang
          mendukungnya).
        </li>
        <li>
          <strong>Mode:</strong> <strong>Manual</strong> bertanya sebelum mengedit dan menjalankan perintah,{' '}
          <strong>Terima edit</strong> mengedit file proyek tanpa bertanya, <strong>Rencana</strong> menelusuri dan
          menyajikan rencana sebelum mengubah apa pun, dan <strong>Otomatis</strong> menjalankan yang dinilainya berisiko
          rendah dan memblokir sisanya. Klik mode atau tekan <strong>Shift+Tab</strong> untuk menggantinya.
        </li>
        <li>
          <strong>Menu <code>/</code>:</strong> perintah dan skill, dengan skill milik proyek di urutan pertama, plus lampirkan,
          ringkas percakapan, ekspor ke Markdown, penggunaan, dan lainnya.
        </li>
        <li><strong>Sebutan <code>@</code>:</strong> ketik <code>@</code> untuk menyebut file dari proyek.</li>
        <li><strong>Lampiran:</strong> lampirkan file, atau tempel dan seret gambar.</li>
        <li>
          <strong>Dikte suara:</strong> ketuk mikrofon untuk mendikte. Pilih dikte milik Claude Code atau dikte browser kamu di
          Pengaturan. Browser hanya mengizinkan mikrofon di <code>https://</code> atau di komputer yang menjalankan CloudCC.
        </li>
        <li>Selama Claude bekerja, kamu tetap bisa mengetik: pesannya masuk antrean. Penggunaan konteks sesi ditampilkan di samping kotak pesan.</li>
      </ul>
      <h3>Pertanyaan dan persetujuan</h3>
      <p>
        Saat Claude bertanya, pertanyaannya muncul di atas kotak pesan: pilih satu atau beberapa jawaban, ketik jawaban kamu
        sendiri, atau tambahkan catatan. Persetujuan alat menawarkan <strong>Izinkan</strong>, <strong>Selalu izinkan</strong>,
        atau <strong>Tolak</strong>. Aturan izin di <code>settings.json</code> Claude Code kamu tetap berlaku.
      </p>
      <h3>Peta agen dan panel</h3>
      <p>
        <strong>Peta agen</strong> menampilkan setiap sub-agen secara langsung: apa yang sedang dikerjakannya, berapa lama, dan
        token yang dipakainya, plus daftar tugas Claude. Panel lain menampilkan penggunaan paket, status sesi, dan{' '}
        <code>CLAUDE.md</code> proyek.
      </p>
      <h3>Pemberitahuan</h3>
      <p>
        Pemberitahuan di chat menjelaskan batas (batas 5 jam atau mingguan yang hampir atau sudah tercapai, dan kapan
        direset), error (Claude Code belum masuk, kelebihan beban, tagihan), dan alasan sebuah giliran berhenti. Jika sebuah
        sesi terbuka di aplikasi lain di komputer, kamu bisa mengikutinya di sini; mengirim pesan akan melanjutkannya dari
        CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Setiap proyek punya terminalnya sendiri: shell sungguhan (PTY) yang berjalan di server. Kamu melihat tab yang sama di
        setiap perangkat, dan terminal tetap berjalan setelah kamu menutup halaman. Buka terminal baru, terminal di sebuah
        folder, atau Claude Code CLI.
      </p>
      <p>
        <strong>Buka chat ini di CLI</strong> melanjutkan chat saat ini di tab terminal. Selama Claude berjalan di sana, chat
        web menjadi hanya-baca dan menampilkan bilah <strong>Ke Terminal</strong>; chat bisa diedit lagi setelah kamu keluar
        dari Claude di terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Telusuri file proyek dan edit dengan penyorotan sintaks (<strong>Cmd/Ctrl+S</strong> menyimpan). Unggah, unduh, ganti
        nama, dan hapus. Pengelola file hanya membuka jalur di dalam proyek, termasuk symlink.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Lihat perubahan dan diff, stage file, dan commit dengan pesan yang kamu tulis sendiri atau yang ditulis Claude untuk
        kamu. Ganti dan buat branch, pull, push, baca riwayat, dan buka pull request. CloudCC memakai identitas Git dan login{' '}
        <code>gh</code> atau <code>glab</code> yang sudah ada di komputer.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        Halaman <strong>Plugin</strong> mengelola apa yang bisa dipakai setiap profil Claude: plugin terinstal, marketplace
        dan katalognya, skill, serta konektor MCP beserta statusnya. Aktifkan di mana saja atau hanya untuk satu proyek.
        Tambahkan konektor kustom, edit skill, atau unggah skill sebagai zip. Menginstal plugin atau menambahkan konektor yang
        menjalankan kode di komputer kamu selalu meminta konfirmasi terlebih dahulu.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Chat bisa memakai <strong>Claude in Chrome</strong> untuk bekerja di browser kamu dan memublikasikan{' '}
        <strong>artifact Claude</strong> (halaman, slide, dan papan tulis di akun claude.ai kamu), seperti di CLI dan
        ekstensi VS Code. Aktifkan atau nonaktifkan masing-masing per profil di <strong>Pengaturan › Profil Claude</strong>.
        Claude in Chrome mengikuti pengaturan Claude Code sendiri kecuali kamu mengaturnya di sini.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Setiap folder <code>~/.claude*</code> adalah sebuah profil, dan setiap sesi baru berjalan dengan profil yang kamu
        pilih. <strong>Akun dan penggunaan</strong> menampilkan batas setiap paket (5 jam dan mingguan), angka yang sama
        dengan <code>/usage</code> di Claude Code. Untuk menambahkan akun kedua, masuk ke Claude Code sekali dengan folder
        konfigurasi lain:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC memberi tahu kamu saat Claude memerlukan persetujuan, bertanya, selesai, atau berhenti karena error, dan secara
        opsional saat sub-agen selesai, perintah terminal yang lama berakhir, atau penggunaan mendekati batas. Pilih
        peristiwanya di <strong>Pengaturan › Notifikasi</strong> dan kirim notifikasi uji dari sana.
      </p>
      <ul>
        <li><strong>Di aplikasi:</strong> toast, jumlah belum dibaca di judul tab, dan titik di favicon.</li>
        <li><strong>Di browser:</strong> notifikasi sistem saat halaman tersembunyi.</li>
        <li>
          <strong>Web Push:</strong> dikirim dari komputer ke ponsel kamu, bahkan saat CloudCC tertutup di ponsel. Memerlukan
          HTTPS, dan di iPhone dan iPad hanya berfungsi di aplikasi yang ditambahkan ke Layar Utama.
        </li>
        <li><strong>Aplikasi desktop:</strong> notifikasi native, juga saat jendela tersembunyi.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Akses jarak jauh:</strong> jaringan lokal, Tailscale, domain kustom, atau proxy kamu sendiri.</li>
        <li><strong>Keamanan:</strong> kata sandi, kunci sandi, dua faktor, dan perangkat yang masuk.</li>
        <li><strong>Notifikasi:</strong> peristiwa dan perangkat.</li>
        <li><strong>Profil Claude:</strong> nama, profil default, Claude in Chrome, dan artifact.</li>
        <li><strong>Akun Git</strong> dan <strong>Folder proyek</strong>.</li>
        <li><strong>Selalu aktif:</strong> mulai saat login dan jaga komputer tetap menyala.</li>
        <li><strong>Tampilan:</strong> tema Graphite, Slate, Zinc, atau Terang, warna aksen, ukuran antarmuka, dan lebar chat.</li>
        <li><strong>Bahasa</strong> dan <strong>Dikte</strong>.</li>
      </ul>
      <p>
        CloudCC tersedia dalam 11 bahasa di aplikasi, situs ini, dan CLI: Inggris, Portugis (Portugal dan Brasil), Spanyol,
        Prancis, Jerman, Italia, Jepang, Korea, Tionghoa Tradisional, dan Indonesia.
      </p>

      {/* ───────────── Apps and access ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        Aplikasi desktop untuk macOS, Windows, dan Linux adalah jendela native dan ikon baki (bilah menu) di atas layanan
        latar belakang. Aplikasi ini tidak pernah menjalankan server kedua. Dapatkan dari{' '}
        <a href="/download/">halaman unduhan</a>.
      </p>
      <h3>Komputer ini atau komputer lain</h3>
      <p>Saat pertama kali dibuka, aplikasi menanyakan di mana CloudCC berjalan dan mengingatnya. Ubah nanti dengan <strong>Ganti Koneksi…</strong> di menu aplikasi atau di baki.</p>
      <ul>
        <li>
          <strong>Gunakan komputer ini.</strong> Jika belum ada CloudCC, aplikasi menginstal layanan latar belakang dengan
          salinan CloudCC di dalam aplikasi dan membuka penyiapan di jendelanya. Jika CloudCC sudah terinstal dengan npm,
          aplikasi menemukan layanan yang berjalan dan terhubung ke sana, lalu bertanya sebelum beralih ke salinan yang lebih
          baru dari aplikasi.
        </li>
        <li>
          <strong>Hubungkan ke komputer lain.</strong> Masukkan alamat CloudCC yang berjalan di tempat lain (alamat Tailscale,
          domain kamu sendiri, atau alamat LAN seperti <code>http://192.168.1.64:4317</code>). Aplikasi memeriksa bahwa
          CloudCC merespons di sana, memperingatkan sebelum memakai <code>http://</code> biasa lewat internet, dan kamu masuk
          seperti di browser. Tidak ada yang diinstal di komputer ini. Alamat terbaru disimpan agar bisa dipakai lagi dengan
          satu klik.
        </li>
      </ul>
      <h3>Baki dan jendela</h3>
      <p>
        <strong>Menutup jendela</strong> membuat aplikasi tetap di baki dan layanan tetap berjalan, jadi ponsel kamu masih bisa
        menjangkau komputer. Baki menampilkan chat yang berjalan dan persetujuan yang menunggu, serta memungkinkan kamu
        menjeda atau melanjutkan layanan, membuka saat login, memeriksa pembaruan, keluar dari aplikasi, atau menghentikan
        layanan lalu keluar. Notifikasinya native, dan mengekliknya akan memunculkan jendela kembali.
      </p>
      <h3>Pembaruan</h3>
      <p>
        Aplikasi memeriksa GitHub Releases. Windows dan AppImage Linux diperbarui langsung di tempat. Di macOS, aplikasi
        memberi tahu kamu saat versi baru tersedia dan membuka halaman unduhan. Layanan tetap berjalan setelah pembaruan.
      </p>
      <h3>Pertama kali membuka</h3>
      <p>Build-nya belum ditandatangani, jadi sistem kamu akan bertanya sekali sebelum membuka aplikasi:</p>
      <ul>
        <li>
          <strong>macOS:</strong> klik kanan CloudCC di Aplikasi › Buka, lalu Buka lagi. Atau coba buka, lalu buka Pengaturan
          Sistem › Privasi &amp; Keamanan › Tetap Buka. Atau jalankan:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li><strong>Windows:</strong> jika SmartScreen menampilkan &quot;Windows melindungi PC kamu&quot;, klik Info selengkapnya › Tetap jalankan.</li>
        <li><strong>Linux:</strong> jadikan AppImage dapat dieksekusi lalu jalankan, atau instal paket deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        Tidak ada aplikasi di toko aplikasi: CloudCC adalah Progressive Web App. Buka alamat CloudCC kamu di ponsel dan
        tambahkan ke layar utama untuk mendapatkan ikon dan aplikasi layar penuh.
      </p>
      <ul>
        <li><strong>iPhone dan iPad:</strong> di Safari, ketuk Bagikan, lalu Tambah ke Layar Utama.</li>
        <li><strong>Android:</strong> di Chrome, buka menu, lalu ketuk Instal aplikasi.</li>
      </ul>
      <p>
        Lewat <code>http://</code> biasa (misalnya alamat LAN), iPhone dan iPad tetap bisa menginstal aplikasi, tetapi
        notifikasi, kunci sandi, dan mikrofon memerlukan HTTPS, dan Chrome di Android hanya menambahkan pintasan browser.
        Gunakan <a href="#remote">Tailscale atau domain kustom</a> untuk HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC selalu mendengarkan di <code>127.0.0.1</code>. Pilih cara lain untuk menjangkaunya di{' '}
        <strong>Pengaturan › Akses jarak jauh</strong>:
      </p>
      <table>
        <thead><tr><th>Opsi</th><th>Yang kamu perlukan</th><th>Cocok untuk</th></tr></thead>
        <tbody>
          <tr><td>Jaringan lokal</td><td>Tidak ada</td><td>Ponsel di Wi-Fi yang sama (kode QR)</td></tr>
          <tr><td>Tailscale</td><td>Aplikasi Tailscale di setiap perangkat</td><td>Akses HTTPS privat, tanpa domain</td></tr>
          <tr><td>Domain kustom (Cloudflare Tunnel)</td><td>Domain yang memakai DNS Cloudflare</td><td>Alamat kamu sendiri dari browser mana pun, tanpa port terbuka</td></tr>
          <tr><td>Lanjutan</td><td>Reverse proxy kamu sendiri</td><td>VPS, Caddy, atau nginx yang sudah ada</td></tr>
        </tbody>
      </table>
      <h3>Jaringan lokal</h3>
      <p>
        Aktifkan <strong>Jaringan lokal</strong> dan CloudCC juga akan mendengarkan di alamat LAN kamu (misalnya{' '}
        <code>http://192.168.1.42:4317</code>). Pindai kode QR dengan ponsel kamu. Localhost tetap berfungsi saat kamu
        mengaktifkan atau menonaktifkannya.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instal <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> di komputer dan di ponsel kamu, masuk ke keduanya dengan akun yang
        sama, lalu pilih <strong>Tailscale</strong>. CloudCC menjalankan <code>tailscale serve</code> dan memberi kamu alamat
        HTTPS seperti <code>https://my-pc.tail1234.ts.net</code> yang hanya bisa dijangkau perangkat kamu.
      </p>
      <h3>Domain kustom dengan Cloudflare Tunnel (terpandu)</h3>
      <ol>
        <li>
          Instal <code>cloudflared</code> (di Linux, gunakan <a href={CLOUDFLARED_LINUX}>paket Linux</a>):
          <CloudflaredBlock />
        </li>
        <li>
          DNS domain kamu harus berada di Cloudflare (paket gratis sudah cukup). Domain tetap terdaftar di tempat semula; kamu
          hanya mengubah nameserver-nya. Pastikan catatan situs web dan email kamu ikut terbawa.
        </li>
        <li>
          Di CloudCC, pilih <strong>Domain kustom</strong>, masuk ke Cloudflare, pilih domain, dan ketik hostname seperti{' '}
          <code>claude.example.com</code>.
        </li>
      </ol>
      <p>CloudCC membuat tunnel dan catatan DNS, lalu menjaga tunnel tetap berjalan, juga setelah restart. Tidak ada port yang dibuka di router kamu.</p>
      <h3>Lanjutan: gunakan proxy kamu sendiri</h3>
      <p>Arahkan reverse proxy apa pun ke port lokal dan masukkan alamatnya sebagai <strong>URL publik</strong>. Dengan Caddy:</p>
      <CaddyBlock />
      <p>Pastikan proxy meneruskan WebSocket: chat dan terminal memerlukannya (Caddy dan versi nginx terbaru melakukannya).</p>
      <p>
        <strong>Catatan:</strong> membuka CloudCC ke internet membuat halaman masuknya publik. Gunakan kata sandi yang kuat dan
        tambahkan kunci sandi atau dua faktor.
      </p>

      {/* ───────────── Reference ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC bisa dimulai saat kamu login dan dimulai ulang jika berhenti. Penyiapan menawarkannya, atau jalankan{' '}
        <code>cloudcc service install</code>. Layanan diinstal <strong>hanya untuk pengguna kamu</strong>, jadi tidak pernah
        meminta kata sandi admin.
      </p>
      <table>
        <thead><tr><th>Sistem</th><th>Cara dimulai</th><th>Menjaga tetap menyala dengan</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tugas Task Scheduler <code>CloudCC</code> saat log on (jendela tersembunyi)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unit pengguna systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Jika kamu memulai CloudCC dengan <code>npx</code>, menginstal layanan akan terlebih dahulu menginstal CloudCC secara
        global, sehingga layanan tidak bergantung pada cache sementara npm. Fitur menjaga komputer tetap menyala bisa
        dimatikan di Pengaturan.
      </p>
      <h3>Setelah restart</h3>
      <p>
        Memulai ulang CloudCC (atau komputer) menutup chat dan terminal yang berjalan di dalamnya. Chat yang sedang di tengah
        giliran menampilkan alasan Claude berhenti dan tombol <strong>Lanjut</strong>, dan pesan yang dikirim ke chat yang
        tertutup karena restart akan melanjutkan sesinya alih-alih gagal.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Perintah</th><th>Fungsinya</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Memulai CloudCC (sama dengan <code>cloudcc start</code>). Jika sudah berjalan di port tersebut, langsung membukanya.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Memulai di port (default 4317) dan alamat (default <code>127.0.0.1</code>, atau <code>0.0.0.0</code> jika akses jaringan lokal aktif) tertentu, tanpa membuka browser jika kamu mau.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mencetak (dan membuka) tautan penyiapan sekali pakai.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Menampilkan apakah CloudCC sedang berjalan.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Menginstal layanan latar belakang dan memulainya.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Menghapus layanan latar belakang.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Menampilkan status layanan.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Memulai layanan latar belakang.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Menghentikannya (akan dimulai lagi saat kamu login berikutnya).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Mengatur kata sandi baru. Sekaligus mematikan dua faktor dan mengeluarkan semua perangkat.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Bantuan untuk sebuah perintah.</td></tr>
        </tbody>
      </table>
      <h3>Opsi global</h3>
      <table>
        <thead><tr><th>Opsi</th><th>Fungsinya</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Bahasa pesan: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Mencetak versi.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Menampilkan bantuan.</td></tr>
        </tbody>
      </table>
      <p>
        Tanpa <code>--lang</code>, CLI memakai <code>CLOUDCC_LANG</code>, lalu <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code>, dan locale sistem.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC menyimpan datanya sendiri di <code>~/.cloudcc</code> (atau <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Jalur</th><th>Isi</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Akun (hash Argon2), kunci sandi, sesi perangkat, profil, proyek tersimpan, dan pengaturan akses jarak jauh. Hanya bisa dibaca oleh kamu.</td></tr>
          <tr><td><code>meta.json</code></td><td>Sematan, sesi yang diganti nama, dan penimpaan proyek.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Pengaturan notifikasi, langganan Web Push, dan kunci VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chat yang terpotong restart di tengah giliran.</td></tr>
          <tr><td><code>icons/</code></td><td>Ikon plugin dan konektor yang di-cache.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token yang dipakai aplikasi desktop untuk membaca status baki.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Output layanan latar belakang.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>membaca</strong> file sesi Claude Code dan tidak pernah mengeditnya; sematan dan nama disimpan di{' '}
        <code>meta.json</code>.
      </p>
      <h3>Variabel lingkungan</h3>
      <table>
        <thead><tr><th>Variabel</th><th>Default</th><th>Arti</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Tempat CloudCC menyimpan datanya.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Folder home kamu</td><td>Folder yang dipindai untuk mencari profil <code>.claude*</code>.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Locale sistem</td><td>Bahasa CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>Disertakan dengan Agent SDK</td><td>Jalur ke binary Claude Code yang dipakai untuk perintah plugin.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Tidak diatur</td><td>Menolak menginstal, memulai, atau menghentikan layanan latar belakang dalam proses ini.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Tidak diatur</td><td>Mencetak error server, error notifikasi, dan stderr Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC memberi siapa pun yang masuk sebuah terminal di komputer kamu. CloudCC dibangun dengan mempertimbangkan hal itu:</p>
      <ul>
        <li><strong>Hanya localhost secara default.</strong> Jaringan lokal dan akses jarak jauh harus kamu aktifkan sendiri.</li>
        <li><strong>Tautan penyiapan sekali pakai:</strong> hanya orang yang bisa melihat terminal kamu yang dapat membuat akun.</li>
        <li><strong>Kata sandi:</strong> minimal 6 karakter dengan huruf, angka, dan simbol, diperiksa terhadap kata sandi umum dan nama pengguna kamu, di-hash dengan Argon2id.</li>
        <li><strong>Kunci sandi</strong> (WebAuthn) dan <strong>dua faktor</strong> dengan aplikasi TOTP apa pun, plus kode pemulihan sekali pakai.</li>
        <li><strong>Penguncian:</strong> 5 kali gagal masuk (kata sandi atau kunci sandi) mengunci proses masuk selama 15 menit.</li>
        <li><strong>Sesi perangkat:</strong> cookie HttpOnly dan SameSite selama 30 hari, tercantum di Pengaturan dan bisa dicabut satu per satu. Mengganti kata sandi mengeluarkan semua perangkat lain.</li>
        <li><strong>Perlindungan lintas situs:</strong> permintaan yang mengubah status dan WebSocket harus berasal dari halaman CloudCC itu sendiri.</li>
        <li><strong>File tetap di dalam proyek:</strong> pengelola file menolak jalur di luar proyek, termasuk symlink.</li>
        <li><strong>Kode hanya berjalan atas izin kamu:</strong> menginstal plugin atau menambahkan server MCP stdio selalu meminta konfirmasi terlebih dahulu.</li>
        <li><strong>Izin Claude tetap berlaku:</strong> mode dan aturan di <code>settings.json</code> Kamu bekerja seperti di CLI; persetujuan hanya muncul di browser.</li>
      </ul>
      <p>Menemukan kerentanan? Lihat <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>Browser tidak terbuka</h3>
      <p>Salin tautan yang dicetak di terminal. Tautannya hilang? Jalankan <code>cloudcc setup</code>.</p>
      <h3>Port 4317 sudah dipakai</h3>
      <p>
        Jalankan <code>cloudcc start --port 4318</code>. Jika CloudCC sendiri sudah berjalan (misalnya sebagai layanan),{' '}
        <code>cloudcc</code> langsung membukanya. <code>cloudcc service status</code> menampilkan apa yang terinstal dan
        berjalan.
      </p>
      <h3>Saya lupa kata sandi atau kehilangan ponsel</h3>
      <p>Di komputer, jalankan <code>cloudcc reset-password</code>. Perintah ini juga mematikan dua faktor dan mengeluarkan semua perangkat.</p>
      <h3>&quot;Claude Code belum masuk&quot; atau error autentikasi di chat</h3>
      <p>
        CloudCC memakai login Claude Code kamu yang sudah ada. Jalankan <code>claude</code> di terminal dan masuk (atau{' '}
        <code>/login</code>). Untuk profil kedua, jalankan <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> sekali dan
        masuk di sana.
      </p>
      <h3>Ponsel saya tidak bisa menjangkau alamat LAN</h3>
      <p>Aktifkan Jaringan lokal di Pengaturan, pastikan kedua perangkat terhubung ke Wi-Fi yang sama, dan izinkan Node.js (atau aplikasi CloudCC) di firewall kamu.</p>
      <h3>Notifikasi tidak sampai ke ponsel saya</h3>
      <p>Web Push memerlukan HTTPS (Tailscale atau domain kustom). Di iPhone dan iPad, fitur ini hanya berfungsi di aplikasi yang ditambahkan ke Layar Utama. Kirim notifikasi uji dari Pengaturan › Notifikasi.</p>
      <h3>Mikrofon diblokir</h3>
      <p>Browser hanya mengizinkan mikrofon di alamat <code>https://</code> atau di <code>localhost</code>. Gunakan Tailscale atau domain kustom, atau buka CloudCC langsung di komputernya.</p>
      <h3>Terminal tidak terbuka di macOS</h3>
      <p>Instal ulang dengan <code>npm i -g cloudcc</code>; CloudCC memperbaiki izin helper terminal saat dimulai.</p>
      <h3>Layanan tidak berjalan di Linux setelah reboot</h3>
      <p>Lingering menjaga layanan pengguna tetap berjalan tanpa sesi yang terbuka. Jalankan <code>loginctl enable-linger $USER</code> (mungkin akan meminta kata sandi kamu sekali).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Apakah ini produk resmi Anthropic?</h3>
      <p>
        Bukan. CloudCC adalah proyek komunitas dan tidak berafiliasi dengan Anthropic. CloudCC memakai Claude Agent SDK resmi
        dan login Claude Code kamu sendiri.
      </p>
      <h3>Apakah berbayar?</h3>
      <p>CloudCC gratis dan open source. Penggunaan Claude kamu ditagih seperti biasa oleh paket Claude atau kunci API kamu.</p>
      <h3>Apakah kode saya melewati server CloudCC?</h3>
      <p>
        Tidak. CloudCC berjalan di komputer kamu. Hanya apa yang memang sudah dikirim Claude Code ke Anthropic yang keluar dari
        komputer. Dengan Cloudflare atau Tailscale, lalu lintas melewati akun kamu sendiri di jaringan mereka, terenkripsi,
        tanpa layanan CloudCC di antaranya.
      </p>
      <h3>Bisakah saya memakainya dengan lebih dari satu akun Claude?</h3>
      <p>Bisa. Setiap folder <code>~/.claude*</code> adalah sebuah profil, setiap sesi baru berjalan dengan profil yang kamu pilih, dan halaman penggunaan menampilkan batas setiap paket.</p>
      <h3>Apakah saya perlu aplikasi desktop?</h3>
      <p>Tidak. <code>npx cloudcc</code> memberi kamu CloudCC yang sama di browser. Aplikasi menambahkan jendela, ikon baki, dan notifikasi native, serta bisa diinstal tanpa Node.js.</p>
      <h3>Di mana saya melaporkan bug?</h3>
      <p>Buka issue di <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
