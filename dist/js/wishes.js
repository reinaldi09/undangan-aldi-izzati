import { $, sanitizeShortText, safeHttpsUrl } from './dom.js';

const WISH_STORAGE_KEY = 'maroon-wedding-wishes';

function loadLocalWishes() {
  try {
    const data = JSON.parse(localStorage.getItem(WISH_STORAGE_KEY) || '[]');
    if (Array.isArray(data)) {
      return data.filter(w => w && typeof w.name === 'string' && typeof w.message === 'string');
    }
  } catch {
    // Ignore storage errors.
  }
  return [];
}

function saveLocalWishes(list) {
  try {
    localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // Ignore storage errors.
  }
}

function formatWishTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

export function initWishesBoard(config) {
  const form = $('#wish-form');
  const listEl = $('#wish-list');
  const countEl = $('#wish-count');
  const refreshBtn = $('#wish-refresh');
  const statusEl = $('#form-status');
  if (!form || !listEl) return;

  let wishes = loadLocalWishes();

  function renderWishes() {
    listEl.replaceChildren();
    countEl.textContent = wishes.length ? `Ucapan & Doa (${wishes.length})` : 'Ucapan & Doa';
    if (!wishes.length) {
      const empty = document.createElement('p');
      empty.className = 'wish-empty';
      empty.textContent = 'Jadilah yang pertama menuliskan doa dan ucapan terbaik untuk Aldi & Izzati.';
      listEl.append(empty);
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
      listEl.append(article);
    }
  }

  async function fetchRemoteWishes() {
    const apiUrl = safeHttpsUrl(config.apiUrl);
    if (!apiUrl) return;
    if (refreshBtn) refreshBtn.hidden = false;
    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${apiUrl}${sep}action=wishes`);
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data?.wishes) ? data.wishes : null);
      if (list) {
        wishes = list.filter(w => w && typeof w.name === 'string' && typeof w.message === 'string');
        saveLocalWishes(wishes);
        renderWishes();
      }
    } catch {
      // Keep locally cached wishes if network fails.
    }
  }

  renderWishes();
  fetchRemoteWishes();
  if (refreshBtn) refreshBtn.onclick = () => fetchRemoteWishes();

  form.onsubmit = async event => {
    event.preventDefault();
    const submitBtn = $('#wish-submit');
    const honeypot = form.elements.website?.value?.trim() || '';
    const entry = {
      type: 'wish',
      name: sanitizeShortText(form.elements.name.value, 80),
      message: String(form.elements.message.value || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, 600),
      website: honeypot,
      timestamp: new Date().toISOString(),
    };

    if (!entry.name || !entry.message) {
      statusEl.textContent = 'Mohon isi nama dan ucapan Anda.';
      return;
    }

    submitBtn.disabled = true;
    statusEl.textContent = 'Mengirim ucapan…';

    const displayEntry = { name: entry.name, message: entry.message, timestamp: entry.timestamp };
    wishes = [displayEntry, ...wishes];
    saveLocalWishes(wishes);
    renderWishes();
    form.elements.message.value = '';

    const apiUrl = safeHttpsUrl(config.apiUrl);
    let syncedRemote = false;
    if (apiUrl && !honeypot) {
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(entry),
        });
        if (res.ok) {
          syncedRemote = true;
          await fetchRemoteWishes();
        }
      } catch {
        // Optimistic render remains visible even when offline.
      }
    }

    statusEl.textContent = syncedRemote
      ? 'Terima kasih! Ucapan & doa Anda telah ditampilkan untuk semua tamu.'
      : (apiUrl
        ? 'Ucapan ditampilkan di halaman ini (sinkronisasi spreadsheet tertunda).'
        : 'Terima kasih! Ucapan & doa Anda telah ditampilkan di halaman ini.');
    submitBtn.disabled = false;
  };
}
