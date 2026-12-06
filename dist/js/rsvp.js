import { $, sanitizeShortText, safeHttpsUrl } from './dom.js';

const RSVP_STORAGE_KEY = 'maroon-wedding-rsvp-last';

export function initRsvpForm(config) {
  const form = $('#rsvp-form');
  const attendanceFields = $('#rsvp-attendance-fields');
  const statusEl = $('#rsvp-status');
  const summaryEl = $('#rsvp-summary');
  if (!form) return;

  function syncAttendanceFields() {
    const hideDetails = form.elements.attendance.value === 'Berhalangan Hadir';
    attendanceFields.hidden = hideDetails;
    form.elements.session.disabled = hideDetails;
    form.elements.guests.disabled = hideDetails;
  }

  form.elements.attendance.addEventListener('change', syncAttendanceFields);
  syncAttendanceFields();

  function renderSummary(entry) {
    if (!entry || !entry.name || !summaryEl) return;
    summaryEl.hidden = false;
    summaryEl.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = 'Konfirmasi Tercatat';
    const detail = document.createElement('p');
    const extras = entry.attendance === 'Berhalangan Hadir'
      ? entry.attendance
      : `${entry.attendance} • ${entry.session} • ${entry.guests} orang`;
    detail.textContent = `${entry.name} — ${extras}`;
    summaryEl.append(title, detail);
  }

  try {
    const saved = JSON.parse(localStorage.getItem(RSVP_STORAGE_KEY) || 'null');
    if (saved) renderSummary(saved);
  } catch {
    // Ignore storage restriction errors.
  }

  form.onsubmit = async event => {
    event.preventDefault();
    const submitBtn = $('#rsvp-submit');
    const attendance = form.elements.attendance.value;
    const honeypot = form.elements.website?.value?.trim() || '';
    const entry = {
      type: 'rsvp',
      name: sanitizeShortText(form.elements.name.value, 80),
      attendance: sanitizeShortText(attendance, 40),
      session: attendance === 'Berhalangan Hadir' ? '-' : sanitizeShortText(form.elements.session.value, 40),
      guests: attendance === 'Berhalangan Hadir' ? '0' : sanitizeShortText(form.elements.guests.value, 10),
      phone: sanitizeShortText(form.elements.phone.value, 25),
      note: sanitizeShortText(form.elements.note.value, 200),
      website: honeypot,
      timestamp: new Date().toISOString(),
    };

    if (!entry.name || !entry.attendance) {
      statusEl.textContent = 'Mohon lengkapi nama dan status kehadiran.';
      return;
    }

    submitBtn.disabled = true;
    statusEl.textContent = 'Mengirim konfirmasi…';

    const apiUrl = safeHttpsUrl(config.apiUrl);
    let syncedRemote = false;
    if (apiUrl && !honeypot) {
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(entry),
        });
        if (res.ok) syncedRemote = true;
      } catch {
        // Fallback cleanly to local persistence.
      }
    }

    const localEntry = { ...entry };
    delete localEntry.website;
    try {
      localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(localEntry));
    } catch {
      // Ignore storage restriction errors.
    }

    renderSummary(localEntry);
    const wishName = $('#wish-form')?.elements?.name;
    if (wishName && !wishName.value) wishName.value = localEntry.name;

    statusEl.textContent = syncedRemote
      ? 'Terima kasih! Konfirmasi kehadiran Anda telah tercatat di daftar tamu.'
      : (apiUrl
        ? 'Koneksi ke spreadsheet terganggu; konfirmasi disimpan sementara di perangkat ini.'
        : 'Terima kasih! Konfirmasi kehadiran Anda telah tercatat.');
    submitBtn.disabled = false;
  };
}
