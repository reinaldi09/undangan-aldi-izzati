import { $, sanitizeShortText, safeHttpsUrl } from './dom.js';

function applyGuestName(name) {
  const clean = sanitizeShortText(name, 80);
  if (!clean) return;
  const guestEl = $('#guest');
  if (guestEl) guestEl.textContent = clean;
  const rsvpName = $('#rsvp-form')?.elements?.name;
  const wishName = $('#wish-form')?.elements?.name;
  if (rsvpName && !rsvpName.value) rsvpName.value = clean;
  if (wishName && !wishName.value) wishName.value = clean;
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

async function resolveGuestFromSpreadsheet(config, code) {
  const cleanCode = sanitizeShortText(code, 32);
  if (!cleanCode || !/^[a-zA-Z0-9_-]+$/.test(cleanCode)) return;
  const target = cleanCode.toLowerCase();

  try {
    const apiUrl = safeHttpsUrl(config.apiUrl);
    if (apiUrl) {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${apiUrl}${sep}action=guest&id=${encodeURIComponent(cleanCode)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.name) {
          applyGuestName(data.name);
          return;
        }
      }
    }

    const csvUrl = safeHttpsUrl(config.guestSheetCsvUrl);
    if (csvUrl) {
      const res = await fetch(csvUrl);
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
    // Keep default guest placeholder cleanly if offline.
  }
}

export function initGuestPersonalization(config) {
  const params = new URLSearchParams(window.location.search);
  const directGuest = params.get('to');
  const guestId = params.get('id') || params.get('guest');
  if (directGuest) applyGuestName(directGuest);
  else if (guestId) resolveGuestFromSpreadsheet(config, guestId);
}
