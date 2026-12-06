# Security Audit & Hardening Report

**Scope**: Seluruh berkas frontend (`dist/`), konfigurasi static hosting (`_headers`, `vercel.json`, `netlify.toml`), local server (`scripts/serve.mjs`), dan backend Google Apps Script (`backend/google-apps-script.gs`).
**Status Akhir**: **HARDENED & VERIFIED** (`npm run security:check` + E2E CSP check lulus dengan 0 temuan).

---

## Ringkasan Temuan & Perbaikan

| ID | Tingkat | Area | Temuan Awal | Perbaikan Diterapkan | Status |
| --- | --- | --- | --- | --- | --- |
| SEC-01 | Medium | HTTP Headers | Belum ada `Content-Security-Policy`, `X-Frame-Options`, `Permissions-Policy`, dan `Strict-Transport-Security`. | Menambahkan strict CSP **tanpa `'unsafe-inline'`** (`default-src 'self'; script-src 'self'; style-src 'self'; ...`), `X-Frame-Options: DENY`, `HSTS`, dan `Permissions-Policy` secara sinkron di `dist/_headers`, `vercel.json`, `netlify.toml`, dan `scripts/serve.mjs`. Mengubah `.spark` dari `cssText` ke CSSOM `style.setProperty`. | **Fixed** |
| SEC-02 | Medium | Apps Script Backend | `doPost` belum memiliki batas ukuran payload, allowlist enum, rate limiter/dedup, dan membocorkan `String(err)` ke respons publik. | Menambahkan batas payload `4 KB` sebelum `JSON.parse`, allowlist ketat (`ALLOWED_ATTENDANCE`, `ALLOWED_SESSIONS`, `ALLOWED_GUESTS`), honeypot anti-bot (`website`), rate limiter (`60/menit`) + dedup `60 detik` via `CacheService`, `LockService`, sanitasi formula injection (`=`, `+`, `-`, `@`), validasi regex `?id=`, serta pesan error generik untuk publik. | **Fixed** |
| SEC-03 | Low | Frontend Input & Links | Parameter `?to=` belum dibatasi panjang/karakter kontrol; tautan eksternal hanya `rel="noopener"`; URL konfigurasi belum divalidasi skemanya. | Membatasi `?to=` maks 80 karakter & membersihkan karakter kontrol, menambah `rel="noopener noreferrer"` pada seluruh `target="_blank"`, dan menambahkan validator `safeHttpsUrl()` untuk `mapUrl` & `apiUrl`. | **Fixed** |
| SEC-04 | Low | Repo & Dev Server Hygiene | Skrip legacy `download-assets.mjs` masih merujuk situs template eksternal; `serve.mjs` belum menolak metode selain `GET/HEAD`. | Menghapus `download-assets.mjs`, memindahkan server ke `scripts/serve.mjs` dengan penolakan `405` + path traversal guard + header keamanan lengkap, serta menambah automated CI gate (`scripts/security-check.mjs` + `.github/workflows/ci.yml`). | **Fixed** |
| SEC-05 | Info | Secrets & XSS Sinks | Pemeriksaan rahasia/credential & DOM XSS (`innerHTML`, `eval`, `document.write`). | **0 secret/credential terekspose** (termasuk riwayat Git bersih) dan **0 unsafe DOM XSS sinks** (100% `textContent` / `createElement`). | **Passed** |

---

## Catatan Operasional

1. **Sinkronisasi Apps Script**: Agar proteksi SEC-02 aktif di Google Cloud Anda, salin ulang isi terbaru [backend/google-apps-script.gs](../backend/google-apps-script.gs) ke editor Apps Script Spreadsheet Anda → **Deploy → Manage deployments → Edit → New version → Deploy** *(URL `/exec` tetap sama, tidak perlu ubah `config.js`)*.
2. **Automated Security Gate**: Jalankan `npm run security:check` sebelum setiap rilis; GitHub Actions (`.github/workflows/ci.yml`) juga menjalankannya otomatis di setiap `push` dan `pull_request`.
