# Aldi & Izzati — Undangan Pernikahan Palembang

Undangan pernikahan digital statis bernuansa merah marun dan emas songket Palembang untuk **Ahmad Reinaldi Akbar, S.T. (Aldi)** & **Izzati Adha Pratitis, S.Kep., Ns., M.Kep. (Izzati)** — **Sabtu, 23 Januari 2027**.

Tidak memerlukan build step maupun instalasi package tambahan. Seluruh berkas produksi berada di dalam folder `dist/`.

## Fitur Utama

- **Tanjak Songket Palembang 1 Warna** (`dist/assets/tanjak.svg`) menggantikan seluruh simbol ornamen & favicon.
- **Ilustrasi Pasangan Adat Palembang Beranimasi** (`groom-palembang.png` & `bride-palembang.png`).
- **Our Love Story** (`#story`) dengan 4 bab timeline kisah perjalanan Aldi & Izzati.
- **Rangkaian Acara Terpadu (`#event`)**: Akad Nikah & Resepsi Pernikahan dalam 1 halaman dengan **Countdown Mundur Live** (`Hari`, `Jam`, `Menit`, `Detik`) dan tombol **Save The Date** (`.ics`).
- **Musik Tersemat Langsung** (`dist/assets/music.mp3` — *Wedding Nasheed — Muhammad Al Muqit*, kredit: *Laa*) tanpa iframe atau pop-up YouTube.
- **Konfirmasi Kehadiran (RSVP)** (`#rsvp-section`) & **Ucapan & Doa Live Tanpa Login** (`#wishes`) terhubung langsung ke Google Spreadsheet Anda.
- **Nama Tamu Otomatis dari Spreadsheet** mendukung `?to=Nama%20Tamu` maupun kode singkat `?id=001`.

## Menjalankan Secara Lokal

1. Pastikan Node.js terpasang.
2. Jalankan `node serve.mjs` (atau klik ganda `Start invitation.cmd` di Windows).
3. Buka **http://localhost:5173** di browser.

## Menghubungkan ke Google Spreadsheet (Ucapan Live, RSVP & Daftar Tamu Otomatis)

Agar **Ucapan & Doa** tampil langsung untuk semua tamu tanpa login, **Konfirmasi Kedatangan** otomatis masuk ke Spreadsheet, dan link pendek `?id=` aktif:

1. Buka Google Spreadsheet Anda (*Daftar Undangan Pernikahan*).
2. Klik menu **Extensions → Apps Script**.
3. Tempel seluruh isi file `backend/google-apps-script.gs`, ubah `BASE_URL` jika memakai domain khusus, lalu klik **Save**.
4. Pilih fungsi `setupInvitationSheets` di toolbar atas dan klik **Run** sekali (akan membuat tab `Daftar Tamu`, `Konfirmasi Kehadiran`, dan `Ucapan` secara otomatis).
5. Klik **Deploy → New deployment → Type: Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
   Salin Web App URL (`https://script.google.com/macros/s/.../exec`).
6. Tempel URL tersebut ke field `apiUrl` di `dist/config.js`, lalu commit & push.

> Anda juga dapat mengimpor `spreadsheet/daftar-tamu-template.csv` untuk rumus generator link otomatis (`?to=`, `?id=`) dan tombol kirim WhatsApp (`wa.me`).

## Deployment

Website sudah aktif 24/7 di **Cloudflare Pages** dengan custom domain:
- **https://invitation-aldi-izza.gragih.my.id/** (auto-deploy dari branch `main`, folder `dist/`)

Folder `dist/` juga kompatibel langsung dengan static hosting lain tanpa credential terekspose:

- **GitHub Pages**: Workflow otomatis tersedia di `.github/workflows/deploy.yml` (aktifkan Pages dengan sumber **GitHub Actions** di Settings → Pages).
- **Vercel**: Konfigurasi `vercel.json` sudah mengarah ke `outputDirectory: "dist"`.
- **Netlify**: Konfigurasi `netlify.toml` sudah mengarah ke `publish = "dist"`.

## Verifikasi

- `node verify-music.mjs` — menguji pemutar audio tersemat lokal (`assets/music.mp3`) dan kredit lagu.
- `node verify-browser.mjs` — menjalankan pengujian headless Chrome (viewport `320px–1024px`, Love Story, merged Akad+Resepsi+Countdown, RSVP, Ucapan live, audio tersemat, animasi karakter, dan 0 error runtime).

---

*by gragihprojects*
