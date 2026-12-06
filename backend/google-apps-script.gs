/**
 * Google Apps Script Web App — Undangan Pernikahan Aldi & Izzati
 *
 * Security & Concurrency Hardening:
 * - CacheService (30s read cache untuk daftar Ucapan, 300s untuk lookup Tamu)
 * - LockService (antrean tulis aman untuk 300+ tamu bersamaan)
 * - Payload size cap (4 KB), allowlist enum validation, formula-injection guard
 * - Anti-spam honeypot field + duplicate submission & per-minute flood guard
 * - Generic public error messages (tidak membocorkan detail exception internal)
 * - HYPERLINK("https://wa.me/...", "Kirim WA") otomatis + normalisasi 08 -> 62 + checkbox status
 */

const BASE_URL = 'https://invitation-aldi-izza.gragih.my.id/';
const SHEET_GUESTS = 'Daftar Tamu';
const SHEET_RSVP = 'Konfirmasi Kehadiran';
const SHEET_WISHES = 'Ucapan';
const WISHES_CACHE_KEY = 'wishes_json_v1';
const WISHES_CACHE_TTL_SEC = 30;
const MAX_PAYLOAD_BYTES = 4096;
const MAX_WRITES_PER_MINUTE = 60;

const ALLOWED_ATTENDANCE = ['Hadir', 'Berhalangan Hadir', 'Masih dalam Konfirmasi'];
const ALLOWED_SESSIONS = ['-', 'Keduanya (Akad & Resepsi)', 'Akad Nikah', 'Resepsi Pernikahan'];
const ALLOWED_GUESTS = ['0', '1', '2', '3', '4', '5+'];

function setupInvitationSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Tab Daftar Tamu
  let guestSheet = ss.getSheetByName(SHEET_GUESTS);
  if (!guestSheet) {
    guestSheet = ss.insertSheet(SHEET_GUESTS);
  }
  if (guestSheet.getLastRow() === 0) {
    guestSheet.appendRow([
      'Kode',
      'Nama Tamu',
      'No WA (08/628)',
      'Link Undangan (?to=)',
      'Link Singkat (?id=)',
      'Pesan WhatsApp',
      'Kirim WA',
      'Sudah Dikirim',
    ]);
    guestSheet.appendRow(['001', 'Bapak/Ibu Contoh Tamu', '6281234567890', '', '', '', '', false]);
  } else if (guestSheet.getLastColumn() < 8) {
    guestSheet.getRange(1, 8).setValue('Sudah Dikirim');
  }

  const locale = String(ss.getSpreadsheetLocale() || 'en_US').toLowerCase();
  const sep = /^(id|de|fr|es|it|nl|pt|ru|pl|tr|vi|cs|da|fi|hu|nb|no|ro|sk|sv|uk|el)/.test(locale) ? ';' : ',';

  guestSheet.getRange('A2:A300').setNumberFormat('@');
  guestSheet.getRange('C2:C300').setNumberFormat('@');

  const maxRows = 300;
  const formulas = [];
  for (let row = 2; row <= maxRows; row++) {
    const waFormula =
      `=IF(B${row}=""${sep}""${sep}"Kepada Yth."&CHAR(10)&"Bapak/Ibu/Saudara/i"&CHAR(10)&B${row}&CHAR(10)&"di tempat"&CHAR(10)&CHAR(10)&` +
      `"السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ"&CHAR(10)&` +
      `"Tanpa Mengurangi Rasa Hormat. Kami Bermaksud Mengundang Bapak/Ibu/Saudara/i, untuk menghadiri Acara Pernikahan Kami"&CHAR(10)&CHAR(10)&` +
      `"Info lebih lengkap klik link dibawah ini"&CHAR(10)&D${row}&CHAR(10)&CHAR(10)&` +
      `"Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan untuk hadir dan memberikan doa restu."&CHAR(10)&` +
      `"وَ السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ"&CHAR(10)&CHAR(10)&` +
      `"Kami yang berbahagia"&CHAR(10)&"Aldi dan Izzati")`;

    const phoneClean = `REGEXREPLACE(REGEXREPLACE(TO_TEXT(C${row})${sep}"[^0-9]"${sep}"")${sep}"^0"${sep}"62")`;
    const waHyperlink = `=IF(OR(C${row}=""${sep}F${row}="")${sep}""${sep}HYPERLINK("https://wa.me/"&${phoneClean}&"?text="&ENCODEURL(F${row})${sep}"Kirim WA"))`;

    formulas.push([
      `=IF(B${row}=""${sep}""${sep}"${BASE_URL}?to="&ENCODEURL(B${row}))`,
      `=IF(A${row}=""${sep}""${sep}"${BASE_URL}?id="&ENCODEURL(A${row}))`,
      waFormula,
      waHyperlink,
    ]);
  }
  guestSheet.getRange(2, 4, formulas.length, 4).setFormulas(formulas);
  guestSheet.getRange(2, 8, formulas.length, 1).insertCheckboxes();
  guestSheet.setFrozenRows(1);

  // 2. Tab Konfirmasi Kehadiran (RSVP)
  let rsvpSheet = ss.getSheetByName(SHEET_RSVP);
  if (!rsvpSheet) {
    rsvpSheet = ss.insertSheet(SHEET_RSVP);
  }
  if (rsvpSheet.getLastRow() === 0) {
    rsvpSheet.appendRow([
      'Timestamp',
      'Nama Lengkap',
      'Status Kehadiran',
      'Acara Dihadiri',
      'Jumlah Tamu',
      'No WhatsApp',
      'Catatan',
    ]);
    rsvpSheet.setFrozenRows(1);
  }

  // 3. Tab Ucapan & Doa
  let wishSheet = ss.getSheetByName(SHEET_WISHES);
  if (!wishSheet) {
    wishSheet = ss.insertSheet(SHEET_WISHES);
  }
  if (wishSheet.getLastRow() === 0) {
    wishSheet.appendRow(['Timestamp', 'Nama', 'Ucapan & Doa']);
    wishSheet.setFrozenRows(1);
  }
}

function sanitizeCell(value, maxLen) {
  let text = String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen || 300);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return text;
}

function pickAllowed(value, allowed, fallback) {
  const clean = String(value || '').trim();
  return allowed.indexOf(clean) !== -1 ? clean : fallback;
}

function jsonOut(payload) {
  const str = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return ContentService
    .createTextOutput(str)
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function checkRateLimitAndDedup(cache, fingerprint) {
  const minuteBucket = 'rl_' + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(minuteBucket) || '0');
  if (count >= MAX_WRITES_PER_MINUTE) {
    return 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.';
  }
  const dedupKey = 'dup_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, fingerprint)
  ).slice(0, 32);
  if (cache.get(dedupKey)) {
    return 'Data yang sama baru saja dikirim.';
  }
  cache.put(minuteBucket, String(count + 1), 65);
  cache.put(dedupKey, '1', 60);
  return '';
}

function doGet(e) {
  const action = String((e && e.parameter && e.parameter.action) || 'wishes').toLowerCase();

  if (action === 'wishes') {
    const cache = CacheService.getScriptCache();
    const cached = cache.get(WISHES_CACHE_KEY);
    if (cached) return jsonOut(cached);

    const sheet = getOrCreateSheet(SHEET_WISHES, ['Timestamp', 'Nama', 'Ucapan & Doa']);
    const values = sheet.getDataRange().getValues();
    const wishes = [];
    for (let i = values.length - 1; i >= 1 && wishes.length < 100; i--) {
      const row = values[i];
      const name = String(row[1] || '').trim();
      const message = String(row[2] || '').trim();
      if (!name || !message) continue;
      const ts = row[0] instanceof Date ? row[0].toISOString() : String(row[0] || '');
      wishes.push({ timestamp: ts, name: name, message: message });
    }
    const body = JSON.stringify({ ok: true, wishes: wishes });
    try { cache.put(WISHES_CACHE_KEY, body, WISHES_CACHE_TTL_SEC); } catch (err) {}
    return jsonOut(body);
  }

  if (action === 'guest') {
    const id = String((e && e.parameter && e.parameter.id) || '').trim().toLowerCase();
    if (!id || !/^[a-z0-9_-]{1,32}$/.test(id)) {
      return jsonOut({ ok: false, error: 'Invalid id' });
    }
    const cache = CacheService.getScriptCache();
    const cacheKey = 'guest_' + id;
    const cachedGuest = cache.get(cacheKey);
    if (cachedGuest) return jsonOut(cachedGuest);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_GUESTS) || ss.getSheets()[0];
    const values = sheet.getDataRange().getValues();
    const header = (values[0] || []).map(function (h) { return String(h).toLowerCase(); });
    let codeCol = header.findIndex(function (h) { return /kode|id|slug|no/.test(h); });
    let nameCol = header.findIndex(function (h) { return /nama/.test(h); });
    if (codeCol < 0) codeCol = 0;
    if (nameCol < 0) nameCol = 1;

    for (let i = 1; i < values.length; i++) {
      const rowCode = String(values[i][codeCol] || '').trim().toLowerCase();
      if (rowCode === id) {
        // Only expose guest display name — never return phone numbers or private columns.
        const body = JSON.stringify({ ok: true, id: rowCode, name: String(values[i][nameCol] || '').trim() });
        try { cache.put(cacheKey, body, 300); } catch (err) {}
        return jsonOut(body);
      }
    }
    return jsonOut({ ok: false, error: 'Guest not found' });
  }

  if (action === 'rsvp_summary') {
    const sheet = getOrCreateSheet(SHEET_RSVP, [
      'Timestamp', 'Nama Lengkap', 'Status Kehadiran', 'Acara Dihadiri', 'Jumlah Tamu', 'No WhatsApp', 'Catatan',
    ]);
    const values = sheet.getDataRange().getValues();
    let hadir = 0, berhalangan = 0, konfirmasi = 0;
    for (let i = 1; i < values.length; i++) {
      const status = String(values[i][2] || '').toLowerCase();
      if (status.includes('berhalangan')) berhalangan++;
      else if (status.includes('hadir')) hadir++;
      else if (status) konfirmasi++;
    }
    return jsonOut({
      ok: true,
      total: Math.max(0, values.length - 1),
      hadir: hadir,
      berhalangan: berhalangan,
      konfirmasi: konfirmasi,
    });
  }

  return jsonOut({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const raw = (e && e.postData && e.postData.contents) ? String(e.postData.contents) : '{}';
    if (raw.length > MAX_PAYLOAD_BYTES) {
      return jsonOut({ ok: false, error: 'Payload terlalu besar.' });
    }
    const data = JSON.parse(raw);

    // Silent drop if honeypot field is filled by automated spam bots.
    if (data && String(data.website || '').trim() !== '') {
      return jsonOut({ ok: true });
    }

    lock.waitLock(10000);
    const cache = CacheService.getScriptCache();
    const type = String(data.type || 'wish').toLowerCase();
    const now = new Date();

    if (type === 'rsvp') {
      const name = sanitizeCell(data.name, 80);
      const attendance = pickAllowed(data.attendance, ALLOWED_ATTENDANCE, '');
      if (!name || !attendance) {
        return jsonOut({ ok: false, error: 'Nama dan status kehadiran wajib diisi.' });
      }
      const limitErr = checkRateLimitAndDedup(cache, 'rsvp:' + name.toLowerCase() + ':' + attendance);
      if (limitErr) return jsonOut({ ok: false, error: limitErr });

      const session = attendance === 'Berhalangan Hadir'
        ? '-'
        : pickAllowed(data.session, ALLOWED_SESSIONS, 'Keduanya (Akad & Resepsi)');
      const guests = attendance === 'Berhalangan Hadir'
        ? '0'
        : pickAllowed(data.guests, ALLOWED_GUESTS, '1');
      const phone = sanitizeCell(String(data.phone || '').replace(/[^\d+\-\s()]/g, ''), 25);
      const note = sanitizeCell(data.note || '', 200);

      const sheet = getOrCreateSheet(SHEET_RSVP, [
        'Timestamp', 'Nama Lengkap', 'Status Kehadiran', 'Acara Dihadiri', 'Jumlah Tamu', 'No WhatsApp', 'Catatan',
      ]);
      sheet.appendRow([now, name, attendance, session, guests, phone, note]);
      return jsonOut({ ok: true, type: 'rsvp', timestamp: now.toISOString() });
    }

    const name = sanitizeCell(data.name, 80);
    const message = sanitizeCell(data.message, 600);
    if (!name || !message) {
      return jsonOut({ ok: false, error: 'Nama dan ucapan wajib diisi.' });
    }
    const limitErr = checkRateLimitAndDedup(cache, 'wish:' + name.toLowerCase() + ':' + message.toLowerCase());
    if (limitErr) return jsonOut({ ok: false, error: limitErr });

    const sheet = getOrCreateSheet(SHEET_WISHES, ['Timestamp', 'Nama', 'Ucapan & Doa']);
    sheet.appendRow([now, name, message]);
    try { cache.remove(WISHES_CACHE_KEY); } catch (err) {}
    return jsonOut({
      ok: true,
      type: 'wish',
      wish: { timestamp: now.toISOString(), name: name, message: message },
    });
  } catch (err) {
    console.error('doPost failed:', err);
    return jsonOut({ ok: false, error: 'Permintaan tidak dapat diproses.' });
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}
