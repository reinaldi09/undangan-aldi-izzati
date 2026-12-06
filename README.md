# Aldi & Izzati — Undangan Pernikahan Palembang

Undangan pernikahan digital statis bernuansa merah marun dan emas songket Palembang untuk **Ahmad Reinaldi Akbar, S.T. (Aldi)** & **Izzati Adha Pratitis, S.Kep., Ns., M.Kep. (Izzati)** — **Sabtu, 23 Januari 2027**.

Tidak memerlukan build step maupun instalasi package tambahan. Seluruh berkas produksi berada di dalam folder `dist/`.

## Menjalankan Secara Lokal

1. Pastikan Node.js terpasang.
2. Jalankan `node serve.mjs` (atau klik ganda `Start invitation.cmd` di Windows).
3. Buka **http://localhost:5173** di browser.
4. Untuk membagikan tautan personal kepada tamu, tambahkan parameter `?to=Nama%20Tamu` pada URL (misalnya `https://domain-anda/?to=Bapak%20Ahmad`).

## Kustomisasi

Seluruh konten undangan (nama mempelai, keluarga, alamat, tanggal, jam Akad & Resepsi, lokasi, musik YouTube/lokal, dan rekening tanda kasih) dapat diubah langsung melalui `dist/config.js`.

## Deployment

Folder `dist/` siap langsung di-deploy ke layanan static hosting mana pun tanpa rahasia/credential tambahan:

- **GitHub Pages**: Workflow otomatis tersedia di `.github/workflows/deploy.yml` (aktifkan Pages dengan sumber **GitHub Actions** di Settings → Pages).
- **Vercel**: Konfigurasi `vercel.json` sudah mengarah ke `outputDirectory: "dist"`.
- **Netlify**: Konfigurasi `netlify.toml` sudah mengarah ke `publish = "dist"`.

## Verifikasi

- `node verify-music.mjs` — menguji logika pemutar musik YouTube & audio lokal.
- `node verify-browser.mjs` — menjalankan pengujian headless Chrome (viewport 320px–1024px, aset, simbol Tanjak, urutan mempelai, RSVP, hadiah, watermark, dan pemeriksaan error runtime).

---

*by gragihprojects*
