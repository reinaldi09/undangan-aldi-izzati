const c = window.WEDDING;
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const setText = (selector, value) => all(selector).forEach(el => { el.textContent = value ?? ''; });

const date = new Date(c.date);
const formatDate = options => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'Asia/Jakarta' }).format(date);

document.title = `${c.groomShort} & ${c.brideShort} • Undangan Pernikahan`;
all('[data-names]').forEach(el => el.replaceChildren(
  document.createTextNode(c.groomShort),
  Object.assign(document.createElement('i'), { textContent: '&' }),
  document.createTextNode(c.brideShort),
));
setText('#monogram', `${c.groomShort.charAt(0)}${c.brideShort.charAt(0)}`);
setText('[data-date-label]', formatDate({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase());
setText('[data-day]', formatDate({ weekday: 'long' }));
setText('[data-short-date]', formatDate({ day: '2-digit', month: '2-digit', year: '2-digit' }).replaceAll('/', '.'));

for (const [id, key] of Object.entries({
  bride: 'bride',
  groom: 'groom',
  'bride-family': 'brideFamily',
  'groom-family': 'groomFamily',
  'bride-address': 'brideAddress',
  'groom-address': 'groomAddress',
  ceremony: 'ceremony',
  reception: 'reception',
  'bride-city': 'brideCity',
  'groom-city': 'groomCity',
  'bride-hosts': 'brideHosts',
  'groom-hosts': 'groomHosts',
})) setText(`#${id}`, c[key]);

setText('[data-venue]', c.venue);
setText('[data-address]', c.address);
$('#map').href = c.mapUrl;

function setInstagram(selector, handle) {
  const el = $(selector);
  if (!el) return;
  const clean = String(handle || '').replace(/^@+/, '').trim();
  if (!clean) { el.hidden = true; return; }
  el.hidden = false;
  el.href = `https://www.instagram.com/${encodeURIComponent(clean)}/`;
  const span = el.querySelector('span');
  if (span) span.textContent = clean;
}
setInstagram('#groom-ig', c.groomInstagram);
setInstagram('#bride-ig', c.brideInstagram);

// Populate guest name automatically from URL (?to=Nama%20Tamu) or spreadsheet lookup (?id=001 / ?guest=001).
function applyGuestName(name) {
  const clean = String(name || '').trim();
  if (!clean) return;
  $('#guest').textContent = clean;
  const rsvpName = $('#rsvp-form')?.elements?.name;
  const wishName = $('#wish-form')?.elements?.name;
  if (rsvpName && !rsvpName.value) rsvpName.value = clean;
  if (wishName && !wishName.value) wishName.value = clean;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '', inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim()); cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

async function resolveGuestFromSpreadsheet(code) {
  const target = String(code || '').trim().toLowerCase();
  if (!target) return;
  try {
    if (c.apiUrl) {
      const res = await fetch(`${c.apiUrl}${c.apiUrl.includes('?') ? '&' : '?'}action=guest&id=${encodeURIComponent(code)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.name) { applyGuestName(data.name); return; }
      }
    }
    if (c.guestSheetCsvUrl) {
      const res = await fetch(c.guestSheetCsvUrl);
      if (res.ok) {
        const rows = (await res.text()).split(/\r?\n/).filter(Boolean).map(parseCsvLine);
        const header = (rows[0] || []).map(h => h.toLowerCase());
        const codeIdx = Math.max(0, header.findIndex(h => /kode|id|slug/.test(h)));
        const nameIdx = Math.max(1, header.findIndex(h => /nama/.test(h)));
        for (const row of rows.slice(1)) {
          if ((row[codeIdx] || '').toLowerCase() === target && row[nameIdx]) {
            applyGuestName(row[nameIdx]);
            return;
          }
        }
      }
    }
  } catch {
    // Keep default guest placeholder if offline.
  }
}

const params = new URLSearchParams(location.search);
const directGuest = params.get('to');
const guestId = params.get('id') || params.get('guest');
if (directGuest) applyGuestName(directGuest);
else if (guestId) resolveGuestFromSpreadsheet(guestId);

// Render Our Love Story timeline from config.
const storyContainer = $('#story-timeline');
if (storyContainer && Array.isArray(c.loveStory)) {
  storyContainer.replaceChildren();
  for (const chapter of c.loveStory) {
    const item = document.createElement('article');
    item.className = 'story-item reveal';
    const dot = document.createElement('span');
    dot.className = 'story-dot';
    dot.setAttribute('aria-hidden', 'true');
    const card = document.createElement('div');
    card.className = 'story-card';
    const header = document.createElement('div');
    header.className = 'story-head';
    const title = document.createElement('h3');
    title.textContent = chapter.title;
    const badge = document.createElement('span');
    badge.className = 'story-date';
    badge.textContent = chapter.date;
    header.append(title, badge);
    card.append(header);
    for (const para of chapter.paragraphs || []) {
      const p = document.createElement('p');
      for (const part of String(para).split(/(\*[^*]+\*)/g)) {
        if (!part) continue;
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          const em = document.createElement('em');
          em.textContent = part.slice(1, -1);
          p.append(em);
        } else {
          p.append(document.createTextNode(part));
        }
      }
      card.append(p);
    }
    item.append(dot, card);
    storyContainer.append(item);
  }
}

// Live countdown timer to the wedding date.
const targetTime = date.getTime();
function updateCountdown() {
  const diff = Math.max(0, targetTime - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  setText('#cd-days', String(days));
  setText('#cd-hours', String(hours));
  setText('#cd-minutes', String(minutes));
  setText('#cd-seconds', String(seconds));
}
updateCountdown();
setInterval(updateCountdown, 1000);

// Red floral layers frame Palembang's Ampera icon and a songket-inspired border.
all('.art').forEach((el, index) => {
  const layers = [
    ['tl', 'tl canopy-sway'], ['tr', 'tr canopy-sway right'],
    ['tl-2', 'tl-leaf sway'], ['tr-2', 'tr-leaf sway right'],
    ['bl-3', 'bl-front sway'], ['br-3', 'br-front sway right'],
    ['bl-2', 'bl base-sway'], ['br-2', 'br base-sway right'],
  ];
  for (const [file, classes] of layers) {
    const layer = document.createElement('div'); layer.className = `art-layer ${classes}`;
    const bloom = document.createElement('div'); bloom.className = 'art-bloom';
    const img = document.createElement('img'); img.src = `assets/${file}.webp`; img.alt = ''; img.decoding = 'async';
    if (index > 0) img.loading = 'lazy';
    bloom.append(img);
    layer.append(bloom);
    el.append(layer);
  }
  const bridge = document.createElement('img'); bridge.src = 'assets/ampera-palembang.png'; bridge.alt = ''; bridge.className = 'ampera-footer'; bridge.loading = index ? 'lazy' : 'eager'; el.append(bridge);
  const border = document.createElement('span'); border.className = 'songket-border'; el.append(border);
  for (let i = 0; i < 9; i++) {
    const spark = document.createElement('span'); spark.className = 'spark';
    spark.style.cssText = `--x:${12 + (i * 23) % 78}%;--y:${15 + (i * 17) % 70}%;--duration:${6 + i % 4}s;--delay:-${i * 1.3}s;`;
    el.append(spark);
  }
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motionEnabled = !reducedMotion.matches;
const motionButton = $('#motion-toggle');
const activePanels = new Set();
let framePending = false;
function updateDepth() {
  framePending = false;
  if (!motionEnabled || document.hidden) return;
  for (const panel of activePanels) {
    const box = panel.getBoundingClientRect();
    const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - box.top - box.height / 2) / innerHeight));
    panel.style.setProperty('--parallax', `${progress * 16}px`);
    panel.style.setProperty('--card-tilt', `${progress * -4}deg`);
  }
}
function scheduleDepth() { if (!framePending && motionEnabled) { framePending = true; requestAnimationFrame(updateDepth); } }
function setMotion(enabled) {
  motionEnabled = enabled && !reducedMotion.matches;
  document.body.classList.toggle('motion-paused', !motionEnabled);
  motionButton.setAttribute('aria-pressed', String(motionEnabled));
  motionButton.setAttribute('aria-label', motionEnabled ? 'Jeda animasi' : 'Aktifkan animasi');
  motionButton.title = reducedMotion.matches ? 'Animasi dinonaktifkan sesuai pengaturan perangkat' : motionButton.getAttribute('aria-label');
  scheduleDepth();
}
motionButton.onclick = () => setMotion(!motionEnabled);
reducedMotion.addEventListener('change', () => setMotion(!reducedMotion.matches));

if ('IntersectionObserver' in window) {
  document.body.classList.add('motion-ready');
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('revealed'); revealObserver.unobserve(entry.target); }
  }, { threshold: 0.08 });
  all('.reveal').forEach(el => revealObserver.observe(el));
  const panelObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
      if (entry.isIntersecting) activePanels.add(entry.target); else activePanels.delete(entry.target);
    }
    scheduleDepth();
  });
  all('.panel').forEach(el => panelObserver.observe(el));
} else {
  all('.panel').forEach(el => { el.classList.add('is-visible'); activePanels.add(el); });
}
window.addEventListener('scroll', scheduleDepth, { passive: true });
window.addEventListener('resize', scheduleDepth, { passive: true });
document.addEventListener('visibilitychange', () => { document.body.classList.toggle('page-inactive', document.hidden); scheduleDepth(); });
setMotion(motionEnabled);

$('#open').onclick = () => {
  $('#open').disabled = true;
  window.invitationMusic.start();
  $('#cover').classList.add('opening');
  setTimeout(() => {
    $('#cover').hidden = true; $('#invitation').hidden = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const heading = $('#home .names'); heading.tabIndex = -1; heading.focus({ preventScroll: true });
    scheduleDepth();
  }, motionEnabled ? 650 : 0);
};

// Load the online map only when its section is near the screen.
function loadMap() {
  if (!$('#map-embed').getAttribute('src')) {
    $('#map-embed').src = `https://maps.google.com/maps?q=${encodeURIComponent(c.mapQuery || c.venue + ' ' + c.address)}&output=embed`;
  }
}
if ('IntersectionObserver' in window) {
  const mapObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { loadMap(); mapObserver.disconnect(); }
  }, { rootMargin: '300px' });
  mapObserver.observe($('#location'));
} else loadMap();

// Dedicated Konfirmasi Kehadiran (RSVP) — sends to Google Sheets via Apps Script without login.
const rsvpStorageKey = 'maroon-wedding-rsvp-last';
const rsvpForm = $('#rsvp-form');
const rsvpAttendanceFields = $('#rsvp-attendance-fields');
const rsvpStatus = $('#rsvp-status');
const rsvpSummary = $('#rsvp-summary');

function syncAttendanceFields() {
  const val = rsvpForm.elements.attendance.value;
  const hideDetails = val === 'Berhalangan Hadir';
  rsvpAttendanceFields.hidden = hideDetails;
  rsvpForm.elements.session.disabled = hideDetails;
  rsvpForm.elements.guests.disabled = hideDetails;
}
rsvpForm.elements.attendance.addEventListener('change', syncAttendanceFields);
syncAttendanceFields();

function renderRsvpSummary(entry) {
  if (!entry || !entry.name) return;
  rsvpSummary.hidden = false;
  rsvpSummary.replaceChildren();
  const title = document.createElement('strong');
  title.textContent = 'Konfirmasi Tercatat';
  const detail = document.createElement('p');
  const extras = entry.attendance === 'Berhalangan Hadir'
    ? entry.attendance
    : `${entry.attendance} • ${entry.session} • ${entry.guests} orang`;
  detail.textContent = `${entry.name} — ${extras}`;
  rsvpSummary.append(title, detail);
}

try {
  const savedRsvp = JSON.parse(localStorage.getItem(rsvpStorageKey) || 'null');
  if (savedRsvp) renderRsvpSummary(savedRsvp);
} catch {}

rsvpForm.onsubmit = async event => {
  event.preventDefault();
  const submitBtn = $('#rsvp-submit');
  const attendance = rsvpForm.elements.attendance.value;
  const entry = {
    type: 'rsvp',
    name: rsvpForm.elements.name.value.trim(),
    attendance,
    session: attendance === 'Berhalangan Hadir' ? '-' : rsvpForm.elements.session.value,
    guests: attendance === 'Berhalangan Hadir' ? '0' : rsvpForm.elements.guests.value,
    phone: rsvpForm.elements.phone.value.trim(),
    note: rsvpForm.elements.note.value.trim(),
    timestamp: new Date().toISOString(),
  };
  if (!entry.name || !entry.attendance) {
    rsvpStatus.textContent = 'Mohon lengkapi nama dan status kehadiran.';
    return;
  }
  submitBtn.disabled = true;
  rsvpStatus.textContent = 'Mengirim konfirmasi…';
  let syncedRemote = false;
  if (c.apiUrl) {
    try {
      const res = await fetch(c.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(entry),
      });
      if (res.ok) syncedRemote = true;
    } catch {}
  }
  try { localStorage.setItem(rsvpStorageKey, JSON.stringify(entry)); } catch {}
  renderRsvpSummary(entry);
  // Pre-fill wish form name for convenience.
  const wishName = $('#wish-form')?.elements?.name;
  if (wishName && !wishName.value) wishName.value = entry.name;
  rsvpStatus.textContent = syncedRemote
    ? 'Terima kasih! Konfirmasi kehadiran Anda telah tercatat di daftar tamu.'
    : (c.apiUrl
      ? 'Koneksi ke spreadsheet terganggu; konfirmasi disimpan sementara di perangkat ini.'
      : 'Terima kasih! Konfirmasi kehadiran Anda telah tercatat.');
  submitBtn.disabled = false;
};

// Live Ucapan & Doa (no login required) — displays publicly from Google Sheets via Apps Script with local fallback.
const wishStorageKey = 'maroon-wedding-wishes';
const wishForm = $('#wish-form');
const wishListEl = $('#wish-list');
const wishCountEl = $('#wish-count');
const wishRefreshBtn = $('#wish-refresh');
const wishStatusEl = $('#form-status');
let wishes = [];

function loadLocalWishes() {
  try {
    const data = JSON.parse(localStorage.getItem(wishStorageKey) || '[]');
    if (Array.isArray(data)) {
      return data.filter(w => w && typeof w.name === 'string' && typeof w.message === 'string');
    }
  } catch {}
  return [];
}

function saveLocalWishes(list) {
  try { localStorage.setItem(wishStorageKey, JSON.stringify(list.slice(0, 60))); } catch {}
}

function formatWishTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
  }).format(d);
}

function renderWishes() {
  wishListEl.replaceChildren();
  wishCountEl.textContent = wishes.length ? `Ucapan & Doa (${wishes.length})` : 'Ucapan & Doa';
  if (!wishes.length) {
    const empty = document.createElement('p');
    empty.className = 'wish-empty';
    empty.textContent = 'Jadilah yang pertama menuliskan doa dan ucapan terbaik untuk Aldi & Izzati.';
    wishListEl.append(empty);
    return;
  }
  for (const wish of wishes.slice(0, 50)) {
    const article = document.createElement('article');
    article.className = 'wish';
    const head = document.createElement('div');
    head.className = 'wish-head';
    const author = document.createElement('strong');
    author.textContent = wish.name;
    head.append(author);
    const formattedTime = formatWishTime(wish.timestamp);
    if (formattedTime) {
      const timeEl = document.createElement('small');
      timeEl.textContent = formattedTime;
      head.append(timeEl);
    }
    const body = document.createElement('p');
    body.textContent = wish.message;
    article.append(head, body);
    wishListEl.append(article);
  }
}

async function fetchRemoteWishes() {
  if (!c.apiUrl) return;
  wishRefreshBtn.hidden = false;
  try {
    const res = await fetch(`${c.apiUrl}${c.apiUrl.includes('?') ? '&' : '?'}action=wishes`);
    if (!res.ok) return;
    const data = await res.json();
    const list = Array.isArray(data) ? data : (Array.isArray(data?.wishes) ? data.wishes : null);
    if (list) {
      wishes = list.filter(w => w && typeof w.name === 'string' && typeof w.message === 'string');
      saveLocalWishes(wishes);
      renderWishes();
    }
  } catch {}
}

wishes = loadLocalWishes();
renderWishes();
fetchRemoteWishes();
wishRefreshBtn.onclick = () => fetchRemoteWishes();

wishForm.onsubmit = async event => {
  event.preventDefault();
  const submitBtn = $('#wish-submit');
  const entry = {
    type: 'wish',
    name: wishForm.elements.name.value.trim(),
    message: wishForm.elements.message.value.trim(),
    timestamp: new Date().toISOString(),
  };
  if (!entry.name || !entry.message) {
    wishStatusEl.textContent = 'Mohon isi nama dan ucapan Anda.';
    return;
  }
  submitBtn.disabled = true;
  wishStatusEl.textContent = 'Mengirim ucapan…';

  // Immediately display the wish on screen without requiring login.
  wishes = [entry, ...wishes];
  saveLocalWishes(wishes);
  renderWishes();
  wishForm.elements.message.value = '';

  let syncedRemote = false;
  if (c.apiUrl) {
    try {
      const res = await fetch(c.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        syncedRemote = true;
        await fetchRemoteWishes();
      }
    } catch {}
  }

  wishStatusEl.textContent = syncedRemote
    ? 'Terima kasih! Ucapan & doa Anda telah ditampilkan untuk semua tamu.'
    : (c.apiUrl
      ? 'Ucapan ditampilkan di halaman ini (sinkronisasi spreadsheet tertunda).'
      : 'Terima kasih! Ucapan & doa Anda telah ditampilkan di halaman ini.');
  submitBtn.disabled = false;
};

// Wedding Gift toggle & copy account number.
$('#gift-toggle').onclick = () => {
  const expanded = $('#gift-toggle').getAttribute('aria-expanded') !== 'true';
  $('#gift-toggle').setAttribute('aria-expanded', String(expanded)); $('#gift-details').hidden = !expanded;
};
const accounts = (c.giftAccounts || []).filter(account => account.number && account.name && account.bank);
if (!accounts.length) {
  const note = document.createElement('p'); note.textContent = 'Informasi rekening akan ditambahkan oleh mempelai.'; $('#bank-list').append(note);
}
for (const account of accounts) {
  const card = document.createElement('article'); card.className = 'bank-card';
  for (const [tag, value, cls] of [['strong', account.bank, ''], ['p', account.number, 'account-number'], ['p', account.name, '']]) {
    const el = document.createElement(tag); el.textContent = value; el.className = cls; card.append(el);
  }
  const button = document.createElement('button'); button.textContent = 'Salin Nomor Rekening';
  button.onclick = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(String(account.number)); $('#gift-status').textContent = 'Nomor rekening berhasil disalin.';
    } catch {
      const number = card.querySelector('.account-number'); const range = document.createRange(); range.selectNodeContents(number);
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      $('#gift-status').textContent = 'Pilih Salin pada nomor yang disorot, atau tekan lama nomor rekening.';
    }
  };
  card.append(button); $('#bank-list').append(card);
}
setText('#gift-address', c.giftAddress ? `Alamat pengiriman hadiah\n${c.giftAddress}` : '');

// Save The Date (.ics calendar download).
$('#calendar').onclick = () => {
  const stamp = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escape = value => value.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(',', '\\,').replaceAll(';', '\\;');
  const locationText = [c.venue, c.address].filter(Boolean).join(', ');
  const text = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maroon Invitation//ID',
    'BEGIN:VEVENT',
    `UID:${stamp(c.date)}@maroon-invitation`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(c.date)}`,
    `DTEND:${stamp(c.end)}`,
    `SUMMARY:${escape('Pernikahan ' + c.groomShort + ' & ' + c.brideShort)}`,
    `DESCRIPTION:${escape('Akad Nikah: ' + c.ceremony + ' | Resepsi: ' + c.reception)}`,
    `LOCATION:${escape(locationText)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'pernikahan-aldi-izzati.ics'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
