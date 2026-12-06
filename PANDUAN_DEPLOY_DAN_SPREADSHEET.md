# Panduan Publish (GitHub Pages & Cloudflare Pages), Sambung Spreadsheet, dan Template WA Blast

---

## 1. Perbandingan Publish & Ketahanan untuk 300 Orang Bersamaan

### Apakah aman jika dibuka 300 orang bersamaan?
**YA, SANGAT AMAN!** Karena website undangan ini berupa **static site murni** (`dist/`) dengan total ukuran aset sekitar ~5 MB (termasuk `music.mp3`), seluruh file langsung dilayani dari CDN tanpa membebani server database.

| Aspek | **Cloudflare Pages (Paling Direkomendasikan)** | **GitHub Pages** |
| --- | --- | --- |
| Biaya | **Gratis selamanya** | **Gratis** (repo publik) |
| Bandwidth & Request | **Unlimited** (tidak ada batas GB/bulan) | Batas lunak **100 GB/bulan** |
| Kecepatan di Indonesia | Sangat cepat (edge CDN di Jakarta & Singapura) | Cepat (Fastly CDN) |
| Kapasitas 300 tamu bersamaan | **Sangat aman** (bahkan kuat 10.000+ tamu) | **Aman** (~1,8 GB total untuk 300 tamu) |
| Cache aset (`_headers`) | Otomatis aktif lewat `dist/_headers` | Default GitHub Pages |

### Bagaimana dengan Google Spreadsheet saat 300 tamu bersamaan?
Kode di `backend/google-apps-script.gs` sudah dioptimasi khusus untuk lonjakan tamu pasca WA Blast:
1. **Nama Tamu (`?to=Nama%20Tamu`)**: Diproses **100% di browser tamu (0 request ke Google Sheets)**, sehingga membuka halaman undangan langsung instan.
2. **Daftar Ucapan (`CacheService`)**: Jawaban daftar ucapan di-cache di memori Google selama 30 detik sehingga ratusan tamu yang membuka bersamaan dilayani dalam milidetik tanpa membebani Google Sheets.
3. **Pengiriman RSVP & Ucapan (`LockService`)**: Dilengkapi antrean lock otomatis agar jika beberapa tamu klik "Kirim" di detik yang sama, datanya tetap rapi masuk ke baris masing-masing tanpa saling menimpa.

---

## 2A. Cara Publish di Cloudflare Pages (Direkomendasikan — 2 Menit)

1. Buka **[https://dash.cloudflare.com](https://dash.cloudflare.com)** lalu login / daftar akun gratis.
2. Di menu kiri, pilih **Workers & Pages** → klik **Create**.
3. Pilih tab **Pages** → klik **Connect to Git**.
4. Hubungkan akun GitHub Anda, lalu pilih repositori **`reinaldi09/undangan-aldi-izzati`**.
5. Pada halaman konfigurasi build:
   - **Project name**: `undangan-aldi-izzati` (URL akan menjadi `https://undangan-aldi-izzati.pages.dev`)
   - **Production branch**: `main`
   - **Framework preset**: `None`
   - **Build command**: *(kosongkan)*
   - **Build output directory**: `dist`
6. Klik **Save and Deploy**. Dalam ~30 detik website langsung live!
7. Setiap kali ada perubahan di GitHub (`git push`), Cloudflare Pages akan otomatis memperbarui website Anda.

---

## 2B. Cara Publish di GitHub Pages (Alternatif — 1 Menit)

Workflow resmi sudah disiapkan di `.github/workflows/deploy.yml`.

1. Buka repositori Anda di **[https://github.com/reinaldi09/undangan-aldi-izzati](https://github.com/reinaldi09/undangan-aldi-izzati)**.
2. Klik tab **Settings** (ikon roda gigi di kanan atas).
3. Di sidebar kiri, klik **Pages**.
4. Pada bagian **Build and deployment → Source**, ubah dari *Deploy from a branch* menjadi **`GitHub Actions`**.
5. Buka tab **Actions** → pilih workflow **Deploy Static Invitation to GitHub Pages** → klik **Run workflow** (atau otomatis jalan saat push berikutnya).
6. Setelah centang hijau selesai (~30 detik), undangan langsung aktif di:
   **`https://reinaldi09.github.io/undangan-aldi-izzati/`**

---

## 3. Cara Menyambungkan Google Spreadsheet Step-by-Step

Panduan ini menghubungkan Spreadsheet **[Daftar Undangan Pernikahan](https://docs.google.com/spreadsheets/d/1mKQLk8fLguyPfhY3C6V8DmiirWYdHaMqVuPQBZBaZno/edit)** Anda agar:
- **Konfirmasi Kedatangan (RSVP)** masuk otomatis ke tab `Konfirmasi Kehadiran`.
- **Ucapan & Doa** masuk ke tab `Ucapan` dan langsung tampil live di website tanpa login.
- **Nama Tamu & Link WA Blast** ter-generate otomatis di tab `Daftar Tamu`.

### Langkah-langkah:
1. **Buka Spreadsheet Anda**: [Daftar Undangan Pernikahan](https://docs.google.com/spreadsheets/d/1mKQLk8fLguyPfhY3C6V8DmiirWYdHaMqVuPQBZBaZno/edit).
2. Di menu atas, klik **Extensions → Apps Script** (akan terbuka tab baru editor Apps Script).
3. Hapus seluruh kode default (`function myFunction() {}`) yang ada di `Code.gs`.
4. Buka file **`backend/google-apps-script.gs`** dari proyek ini, salin seluruh isinya, lalu tempel ke `Code.gs`.
5. **Sesuaikan `BASE_URL`** di baris ke-20 sesuai URL publish Anda:
   - Jika pakai Cloudflare Pages: `const BASE_URL = 'https://undangan-aldi-izzati.pages.dev/';`
   - Jika pakai GitHub Pages: `const BASE_URL = 'https://reinaldi09.github.io/undangan-aldi-izzati/';`
6. Klik ikon **Save** (`Ctrl+S`).
7. **Buat 3 Tab Otomatis**:
   - Pada dropdown fungsi di toolbar atas (di sebelah tombol *Debug*), pilih **`setupInvitationSheets`**.
   - Klik tombol **Run**.
   - Jika muncul popup *Authorization required*: klik **Review permissions** → pilih akun Google Anda → klik **Advanced** → klik **Go to ... (unsafe)** → klik **Allow**.
   - Kembali cek Spreadsheet Anda: tab **`Daftar Tamu`**, **`Konfirmasi Kehadiran`**, dan **`Ucapan`** sudah otomatis terbuat lengkap dengan rumus WA Blast!
8. **Deploy sebagai Web App (agar tamu tidak perlu login)**:
   - Di kanan atas editor Apps Script, klik **Deploy → New deployment**.
   - Klik ikon roda gigi di samping *Select type* → pilih **Web app**.
   - Isi pengaturan:
     - **Description**: `Undangan Aldi Izzati API`
     - **Execute as**: **`Me`** *(wajib)*
     - **Who has access**: **`Anyone`** *(wajib, agar tamu tidak perlu login Google)*
   - Klik **Deploy** → salin **Web app URL** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).
9. **Pasang URL ke Website**:
   - Buka **`dist/config.js`**, cari baris `apiUrl: '',` lalu tempel Web App URL Anda:
     ```js
     apiUrl: 'https://script.google.com/macros/s/AKfycb.../exec',
     ```
   - Simpan, lalu `git commit` & `git push` ke GitHub (website di Cloudflare Pages / GitHub Pages akan otomatis ter-update!).
10. **Uji Coba**:
    - Buka website Anda, coba isi **Konfirmasi Kedatangan** dan kirim 1 **Ucapan & Doa**, lalu cek Spreadsheet Anda — data langsung muncul seketika!

---

## 4. Template Kata-Kata WA Blast (Aldi & Izzati)

### A. Template Resmi (Sesuai Referensi — Sudah Otomatis di Kolom `Pesan WhatsApp` Spreadsheet)

```text
Kepada Yth.
Bapak/Ibu/Saudara/i
[Nama Tamu]
di tempat

السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ
Tanpa Mengurangi Rasa Hormat. Kami Bermaksud Mengundang Bapak/Ibu/Saudara/i, untuk menghadiri Acara Pernikahan Kami

Info lebih lengkap klik link dibawah ini
https://undangan-aldi-izzati.pages.dev/?to=[Nama%20Tamu]

Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu.
وَ السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ

Kami yang berbahagia
Aldi dan Izzati
```

### B. Template Versi Santai (Untuk Sahabat / Rekan Sebaya / Grup)

```text
Assalamu'alaikum Wr. Wb.

Halo [Nama Tamu]! ✨
Dengan penuh rasa syukur, kami ingin mengundangmu untuk hadir dan ikut merayakan hari bahagia pernikahan kami pada Sabtu, 23 Januari 2027 di Palembang.

Detail acara, lokasi, dan konfirmasi kehadiran bisa dilihat di sini ya:
https://undangan-aldi-izzati.pages.dev/?to=[Nama%20Tamu]

Doa restu dan kehadiranmu sangat berarti bagi kami. Sampai jumpa di hari bahagia nanti!

Wassalamu'alaikum Wr. Wb.
Aldi & Izzati
```

### Cara Kirim WA Blast 1-Klik dari Spreadsheet
1. Di tab **`Daftar Tamu`**, cukup isi kolom **B (`Nama Tamu`)** dan kolom **C (`No WA`, format `628xxx`)**.
2. Kolom **D (`Link Undangan`)**, **F (`Pesan WhatsApp`)**, dan **G (`Kirim WA`)** otomatis terisi sendiri!
3. Tinggal klik tautan di kolom **G (`Kirim WA`)** → WhatsApp Web / HP langsung terbuka dengan nama tamu & link personal yang sudah rapi, tinggal tekan **Send**!
