# Aldi & Izzati — Undangan Pernikahan Palembang

Undangan pernikahan digital statis bernuansa merah marun dan songket emas Palembang untuk **Ahmad Reinaldi Akbar, S.T. (Aldi)** & **Izzati Adha Pratitis, S.Kep., Ns., M.Kep. (Izzati)** — **Sabtu, 23 Januari 2027**.

- **Live Production (Cloudflare Pages)**: **https://invitation-aldi-izza.gragih.my.id/**
- **Repository**: https://github.com/reinaldi09/undangan-aldi-izzati

---

## Struktur Proyek

```text
maroon-invitation/
├── .github/workflows/
│   ├── ci.yml                              # CI otomatis: security check & unit tests
│   └── deploy.yml                          # Workflow GitHub Pages (opsional)
├── backend/
│   └── google-apps-script.gs               # Backend Google Sheets (RSVP, Ucapan Live, Daftar Tamu)
├── dist/                                   # Root deploy statis (Cloudflare Pages / GitHub Pages / Vercel / Netlify)
│   ├── _headers                            # HTTP security headers (strict CSP, HSTS) & edge caching
│   ├── index.html                          # Markup semantik halaman undangan
│   ├── config.js                           # Konfigurasi tunggal data mempelai, acara, cerita, dan API URL
│   ├── css/main.css                        # Stylesheet terstruktur dengan token warna & animasi
│   ├── js/                                 # Modul ES terpisah per fitur (zero global pollution)
│   │   ├── app.js                          # Entry point & orkestrator inisialisasi
│   │   ├── dom.js                          # Helper DOM aman (tanpa innerHTML) & validator URL
│   │   ├── guest.js                        # Resolusi nama tamu otomatis (?to=, ?id=, CSV)
│   │   ├── story.js                        # Renderer timeline Our Love Story
│   │   ├── countdown.js                    # Hitung mundur live & export kalender (.ics)
│   │   ├── motion.js                       # Parallax, reveal, dan animasi bunga merah
│   │   ├── music.js                        # Kontroler audio HTML5 tersemat (tanpa YouTube)
│   │   ├── rsvp.js                         # Form Konfirmasi Kehadiran (RSVP) + honeypot
│   │   ├── wishes.js                       # Papan Ucapan & Doa live tanpa login
│   │   └── gift.js                         # Accordion Wedding Gift & salin rekening
│   └── assets/                             # Aset produksi aktif (Tanjak SVG, Ampera PNG, karakter faceless, MP3)
├── docs/
│   ├── ASSETS.md                           # Inventaris & kredit aset visual/audio
│   ├── PANDUAN_DEPLOY_DAN_SPREADSHEET.md   # Panduan publish, sambung Sheets & template WA Blast
│   └── SECURITY_AUDIT.md                   # Laporan audit keamanan & hardening
├── scripts/
│   ├── serve.mjs                           # Server preview lokal ter-hardening
│   └── security-check.mjs                  # Static security & hygiene scanner
├── spreadsheet/
│   └── daftar-tamu-template.csv            # Template CSV Google Sheets dengan rumus HYPERLINK WA
├── tests/
│   ├── music.test.mjs                      # Unit test modul audio
│   └── browser.e2e.mjs                     # End-to-end QA headless Chrome (320px–1024px + CSP)
├── package.json                            # Perintah standar npm
├── netlify.toml / vercel.json              # Konfigurasi alternatif static host
└── Start invitation.cmd                    # Shortcut preview cepat di Windows
```

---

## Perintah Pengembangan & Verifikasi

```bash
npm start            # Jalankan preview lokal di http://127.0.0.1:5173
npm run security:check  # Audit otomatis secret, XSS sinks, headers, dan guard Apps Script
npm run test:unit    # Jalankan unit test modul musik
npm run test:e2e     # Jalankan E2E browser Chrome (DOM, animasi, responsivitas, 0 CSP/JS error)
npm run verify       # Jalankan seluruh rangkaian security + unit + E2E
```

## Dokumentasi Lengkap

- **Deploy, Spreadsheet & WA Blast**: [docs/PANDUAN_DEPLOY_DAN_SPREADSHEET.md](docs/PANDUAN_DEPLOY_DAN_SPREADSHEET.md)
- **Audit Keamanan**: [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)
- **Kredit Aset**: [docs/ASSETS.md](docs/ASSETS.md)

---

*by gragihprojects*
