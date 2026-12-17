import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Instalasi',
  desktop: 'Aplikasi desktop',
  'first-run': 'Menjalankan pertama kali',
  onboarding: 'Penyiapan awal',
  using: 'Memakai CloudCC',
  remote: 'Akses jarak jauh',
  service: 'Layanan latar belakang',
  cli: 'Referensi CLI',
  security: 'Model keamanan',
  troubleshooting: 'Pemecahan masalah',
  faq: 'Tanya jawab',
};

const docs: DocsContent = {
  meta: {
    title: 'Dokumentasi',
    description: 'Instal CloudCC, siapkan, akses dari mana saja, dan jalankan sebagai layanan latar belakang di macOS, Windows, dan Linux.',
  },
  eyebrow: 'Dokumentasi',
  title: 'Dokumentasi CloudCC',
  onThisPage: 'Di halaman ini',
  backHome: 'Kembali ke beranda',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC adalah server kecil yang berjalan di komputermu dan memberimu antarmuka web lengkap untuk Claude Code: proyek,
        chat, sesi live, shell sungguhan, file, dan Git. Kamu bisa membukanya dari ponsel, laptop, atau domain milikmu sendiri.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Kamu perlu <strong>Claude Code yang sudah terinstal dan login</strong> di komputer yang sama (jalankan <code>claude</code> sekali di
        terminal). Pilih salah satu cara berikut:
      </p>
      <h3>npx (disarankan)</h3>
      <NpxBlock />
      <p>Butuh Node.js 22 atau lebih baru. Menjalankan versi terbaru tanpa menginstal apa pun secara global.</p>
      <h3>Skrip macOS / Linux</h3>
      <CurlBlock />
      <p>Mengecek Node.js 22+, menginstal paket <code>cloudcc</code> secara global dengan npm, lalu menjalankannya.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Menginstal Node.js dengan winget kalau belum ada, lalu CloudCC. CloudCC sendiri tidak butuh hak admin.</p>
      <h3>Instalasi global</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC juga tersedia sebagai aplikasi untuk macOS, Windows, dan Linux: jendela native dan ikon tray di atas
        layanan latar belakang. Dapatkan dari <a href="/id/download/">halaman unduhan</a>.
      </p>
      <ul>
        <li><strong>Belum ada CloudCC:</strong> aplikasi memasang layanan latar belakang dengan salinan CloudCC miliknya sendiri, lalu membuka penyiapan di jendelanya. Tidak perlu Node.js.</li>
        <li><strong>CloudCC sudah dipasang dengan npm:</strong> aplikasi menemukan layanan yang berjalan dan tersambung ke sana.</li>
        <li><strong>Menutup jendela</strong> membuat CloudCC tetap di tray (bilah menu di macOS), jadi ponselmu tetap bisa menjangkau komputermu.</li>
      </ul>
      <h3>Peluncuran pertama</h3>
      <p>Aplikasi ini belum ditandatangani, jadi sistemmu akan bertanya sekali sebelum membukanya:</p>
      <ul>
        <li><strong>macOS:</strong> klik kanan CloudCC di Aplikasi › Buka, lalu Buka lagi. Atau buka sekali, lalu masuk ke Pengaturan Sistem › Privasi &amp; Keamanan › Tetap Buka.</li>
        <li><strong>Windows:</strong> jika SmartScreen menampilkan &quot;Windows melindungi PC Anda&quot;, klik Info selengkapnya › Tetap jalankan.</li>
        <li><strong>Linux:</strong> jadikan AppImage dapat dieksekusi (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) lalu jalankan, atau pasang deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Saat server siap, CloudCC <strong>membuka browser dengan sendirinya</strong> di{' '}
        <code>http://localhost:4317/setup?token=…</code>. Token dicetak di terminal dan hanya berlaku sekali: tidak ada orang lain di
        jaringanmu yang bisa mengambil alih penyiapan sebelum kamu.
      </p>
      <p>
        Di mesin tanpa layar (misalnya lewat SSH), browser tidak bisa dibuka, jadi tautan penyiapan hanya dicetak. Buka dari
        perangkat lain lewat tunnel SSH: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Akun</strong>: nama pengguna dan kata sandi (minimal 12 karakter, bukan kata sandi umum atau yang pernah bocor, dan berbeda dari nama pengguna). Disimpan sebagai hash Argon2.</li>
        <li><strong>Autentikasi dua faktor</strong> (opsional): aplikasi autentikator dengan kode 6 digit. Kamu bisa melewatinya dan mengaktifkannya nanti di Pengaturan.</li>
        <li><strong>Profil Claude</strong>: setiap folder <code>~/.claude*</code> yang berisi sesi adalah satu akun. Pilih mana yang ditampilkan dan beri nama. Kalau hanya ada satu profil, pengalih profil disembunyikan.</li>
        <li><strong>Akun Git</strong>: CloudCC membaca identitas Git lokalmu dan login CLI GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Selalu aktif</strong>: mulai bersama komputer, jaga agar tetap menyala selama Claude bekerja, dan pilih akses jarak jauh. Sistem operasi dideteksi langsung di mesin, jadi layanan yang tepat yang diinstal.</li>
        <li><strong>Selesai</strong>: pindai kode QR untuk membuka CloudCC di ponselmu.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li><strong>Proyek</strong> adalah folder yang terlihat seperti kode (ada folder <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Proyek punya chat, file, dan kontrol versi.</li>
        <li><strong>Chat</strong> adalah sesi yang dimulai di tempat lain (folder home, Unduhan, folder sementara).</li>
        <li><strong>Berjalan</strong> menampilkan sesi yang dimulai di CloudCC dan sesi yang berjalan di terminal atau IDE di komputer yang sama.</li>
        <li><strong>Arsip</strong> menyembunyikan sesi dari tampilan utama. File <code>.jsonl</code> aslinya tidak pernah diubah.</li>
        <li>Di dalam sesi, kamu bisa berpindah antara <strong>Chat</strong> (model, tingkat penalaran, mode izin, lampiran, perintah slash, persetujuan), <strong>Shell</strong> (terminal sungguhan), <strong>File</strong>, dan <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Secara bawaan, CloudCC mendengarkan di <code>127.0.0.1:4317</code>. Pilih satu cara untuk menjangkaunya dari luar:</p>
      <table>
        <thead><tr><th>Opsi</th><th>Yang kamu butuhkan</th><th>Cocok untuk</th></tr></thead>
        <tbody>
          <tr><td>Jaringan lokal</td><td>Tidak ada</td><td>Ponsel di Wi-Fi yang sama</td></tr>
          <tr><td>Tailscale</td><td>Aplikasi Tailscale di setiap perangkat</td><td>Akses pribadi, tanpa domain</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Domain yang memakai DNS Cloudflare</td><td>Alamat sendiri yang bisa dibuka dari browser mana pun</td></tr>
          <tr><td>Lanjutan</td><td>Reverse proxy milikmu sendiri</td><td>VPS yang sudah ada, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (terpandu)</h3>
      <ol>
        <li>Instal <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code>, atau package manager Linux kamu).</li>
        <li>Di Pengaturan › Akses jarak jauh, pilih <strong>Domain sendiri</strong> lalu login ke Cloudflare. Pilih domainnya.</li>
        <li>Ketik alamat yang kamu mau, misalnya <code>claude.yourdomain.com</code>. CloudCC membuat tunnel dan record DNS, lalu menjalankannya.</li>
      </ol>
      <p>
        <strong>Nameserver:</strong> paket gratis Cloudflare mengharuskan DNS domainmu ada di Cloudflare. Domainmu tetap terdaftar di
        tempat semula (Hostinger, GoDaddy…); kamu hanya mengganti nameserver-nya. Cloudflare mengimpor record DNS yang sudah ada, tapi
        pastikan record untuk situs web dan email ikut terbawa.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instal Tailscale di komputer dan ponselmu, lalu login dengan akun yang sama. Di Pengaturan › Akses jarak jauh, pilih{' '}
        <strong>Tailscale</strong>: CloudCC menjalankan <code>tailscale serve</code> dan memberimu alamat HTTPS seperti{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Lanjutan: proxy milikmu sendiri</h3>
      <p>Arahkan reverse proxy apa pun ke port lokal, lalu tempel alamat publiknya di <strong>URL publik</strong>. Dengan Caddy:</p>
      <CaddyBlock />
      <p>Pastikan proxy meneruskan WebSocket (Caddy dan versi nginx terbaru sudah melakukannya).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC hanya terinstal untuk pengguna kamu, jadi tidak pernah meminta kata sandi admin.</p>
      <table>
        <thead><tr><th>Sistem</th><th>Cara mulai</th><th>Agar tetap menyala</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent di <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tugas Task Scheduler <code>CloudCC</code> saat logon</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unit pengguna systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Perintah</th><th>Fungsinya</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Menjalankan server (perintah bawaan).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Mencetak tautan penyiapan sekali pakai yang baru.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Mengelola layanan latar belakang.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Mengatur kata sandi baru dari terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Mencetak versi.</td></tr>
        </tbody>
      </table>
      <p>Data disimpan di <code>~/.cloudcc</code> (konfigurasi, indeks sesi, log).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Siapa pun yang sudah login bisa menjalankan perintah di komputermu. Perlakukan kata sandimu seperti kunci SSH.</li>
        <li>Secara bawaan hanya localhost. LAN dan tunnel harus diaktifkan secara eksplisit.</li>
        <li>Kata sandi di-hash dengan Argon2; login dikunci selama 15 menit setelah 5 kali gagal.</li>
        <li>Autentikasi dua faktor TOTP opsional dan sesi per perangkat yang bisa kamu logout dari jarak jauh.</li>
        <li>Pengelola file hanya membuka folder dari proyek yang dikenal.</li>
        <li>Mode izin Claude Code dan aturan <code>settings.json</code> kamu tetap berlaku; permintaan persetujuan muncul di browser.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>&quot;Claude Code is not signed in&quot;</h3>
      <p>Jalankan <code>claude</code> di terminal pada komputer yang sama dan login, lalu muat ulang CloudCC.</p>
      <h3>Port 4317 sedang dipakai</h3>
      <p>Jalankan di port lain: <code>cloudcc start --port 4400</code>.</p>
      <h3>Ponsel tidak bisa menjangkau alamat LAN</h3>
      <p>Aktifkan Jaringan lokal di Pengaturan, pastikan kedua perangkat ada di Wi-Fi yang sama, dan izinkan Node.js di firewall.</p>
      <h3>Shell tidak terbuka di macOS</h3>
      <p>Instal ulang dengan <code>npm i -g cloudcc</code>; CloudCC memperbaiki izin helper terminal saat dijalankan.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>Apakah ini produk resmi Anthropic?</h3>
      <p>Bukan. CloudCC adalah proyek komunitas dan tidak berafiliasi dengan Anthropic.</p>
      <h3>Apakah kodeku keluar dari komputer?</h3>
      <p>Hanya yang memang sudah dikirim Claude Code ke Anthropic. CloudCC berjalan secara lokal; dengan tunnel, lalu lintas melewati akun Cloudflare atau Tailscale milikmu sendiri.</p>
      <h3>Apakah bisa dipakai dengan beberapa akun Claude?</h3>
      <p>Bisa. Setiap folder <code>~/.claude*</code> adalah satu profil, dan sesi baru berjalan dengan profil yang kamu pilih.</p>
      <h3>Di mana aku melaporkan bug?</h3>
      <p>
        Buka issue di <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
