/**
 * Google Apps Script Web App — Undangan Pernikahan Aldi & Izzati
 *
 * Cara pasang (2 menit) di Spreadsheet "Daftar Undangan Pernikahan" Anda:
 * 1. Buka Spreadsheet Anda → menu Extensions → Apps Script.
 * 2. Hapus kode default, tempel seluruh isi file ini, lalu klik Save.
 * 3. Ubah BASE_URL di bawah ke URL undangan Anda (GitHub Pages / Vercel / Netlify).
 * 4. Pilih fungsi `setupInvitationSheets` di toolbar atas → klik Run sekali untuk membuat tab
 *    `Daftar Tamu`, `Konfirmasi Kehadiran`, dan `Ucapan` beserta rumus link otomatisnya.
 * 5. Klik Deploy → New deployment → Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    Klik Deploy → salin Web App URL (https://script.google.com/macros/s/.../exec).
 * 6. Tempel URL tersebut ke `apiUrl` di `dist/config.js`, lalu commit & push.
 *
 * Tamu dapat langsung melihat ucapan, mengirim ucapan, konfirmasi kehadiran, dan membuka nama
 * undangan otomatis TANPA LOGIN. Tidak ada API key atau password yang terekspose di frontend.
 */

const BASE_URL = 'https://reinaldi09.github.io/undangan-aldi-izzati/';
const SHEET_GUESTS = 'Daftar Tamu';
const SHEET_RSVP = 'Konfirmasi Kehadiran';
const SHEET_WISHES = 'Ucapan';

function setupInvitationSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Tab Daftar Tamu (nama otomatis + rumus link undangan & WhatsApp)
  let guestSheet = ss.getSheetByName(SHEET_GUESTS);
  if (!guestSheet) {
    guestSheet = ss.insertSheet(SHEET_GUESTS);
  }
  if (guestSheet.getLastRow() === 0) {
    guestSheet.appendRow([
      'Kode',
      'Nama Tamu',
      'No WA (628xxx)',
      'Link Undangan (?to=)',
      'Link Singkat (?id=)',
      'Pesan WhatsApp',
      'Kirim WA',
    ]);
    guestSheet.appendRow(['001', 'Bapak/Ibu Contoh Tamu', '6281234567890', '', '', '', '']);
  }
  // Isi rumus otomatis untuk baris 2 sampai 200
  const maxRows = 200;
  const formulas = [];
  for (let row = 2; row <= maxRows; row++) {
    formulas.push([
      `=IF(B${row}="","","${BASE_URL}?to="&ENCODEURL(B${row}))`,
      `=IF(A${row}="","","${BASE_URL}?id="&ENCODEURL(A${row}))`,
      `=IF(B${row}="","","Assalamu'alaikum Wr. Wb. Yth. "&B${row}&", tanpa mengurangi rasa hormat kami mengundang Bapak/Ibu/Saudara/i untuk hadir di pernikahan Aldi & Izzati pada Sabtu, 23 Januari 2027. Info lengkap: "&D${row})`,
      `=IF(OR(C${row}="",F${row}=""),"","https://wa.me/"&REGEXREPLACE(TO_TEXT(C${row}),"[^0-9]","")&"?text="&ENCODEURL(F${row}))`,
    ]);
  }
  guestSheet.getRange(2, 4, formulas.length, 4).setFormulas(formulas);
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

  // 3. Tab Ucapan & Doa (Live Public Guestbook)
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
  let text = String(value == null ? '' : value).trim().slice(0, maxLen || 300);
  // Cegah spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return text;
}

function jsonOut(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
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

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'wishes';

  if (action === 'wishes') {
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
    return jsonOut({ ok: true, wishes: wishes });
  }

  if (action === 'guest') {
    const id = String((e && e.parameter && e.parameter.id) || '').trim().toLowerCase();
    if (!id) return jsonOut({ ok: false, error: 'Missing id' });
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
        return jsonOut({ ok: true, id: rowCode, name: String(values[i][nameCol] || '').trim() });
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
    return jsonOut({ ok: true, total: Math.max(0, values.length - 1), hadir: hadir, berhalangan: berhalangan, konfirmasi: konfirmasi });
  }

  return jsonOut({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const type = String(data.type || 'wish').toLowerCase();
    const now = new Date();

    if (type === 'rsvp') {
      const name = sanitizeCell(data.name, 80);
      const attendance = sanitizeCell(data.attendance, 40);
      if (!name || !attendance) return jsonOut({ ok: false, error: 'Nama dan status wajib diisi' });
      const session = sanitizeCell(data.session || '-', 40);
      const guests = sanitizeCell(data.guests || '1', 10);
      const phone = sanitizeCell(data.phone || '', 25);
      const note = sanitizeCell(data.note || '', 200);
      const sheet = getOrCreateSheet(SHEET_RSVP, [
        'Timestamp', 'Nama Lengkap', 'Status Kehadiran', 'Acara Dihadiri', 'Jumlah Tamu', 'No WhatsApp', 'Catatan',
      ]);
      sheet.appendRow([now, name, attendance, session, guests, phone, note]);
      return jsonOut({ ok: true, type: 'rsvp', timestamp: now.toISOString() });
    }

    const name = sanitizeCell(data.name, 80);
    const message = sanitizeCell(data.message, 600);
    if (!name || !message) return jsonOut({ ok: false, error: 'Nama dan ucapan wajib diisi' });
    const sheet = getOrCreateSheet(SHEET_WISHES, ['Timestamp', 'Nama', 'Ucapan & Doa']);
    sheet.appendRow([now, name, message]);
    return jsonOut({
      ok: true,
      type: 'wish',
      wish: { timestamp: now.toISOString(), name: name, message: message },
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
