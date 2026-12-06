import { $, setText } from './dom.js';

export function initCountdownAndCalendar(config, weddingDate) {
  const targetTime = weddingDate.getTime();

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

  const calendarBtn = $('#calendar');
  if (!calendarBtn) return;

  calendarBtn.onclick = () => {
    const stamp = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escapeIcs = value => String(value ?? '')
      .replaceAll('\\', '\\\\')
      .replaceAll('\n', '\\n')
      .replaceAll(',', '\\,')
      .replaceAll(';', '\\;');
    const locationText = [config.venue, config.address].filter(Boolean).join(', ');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Aldi Izzati Invitation//ID',
      'BEGIN:VEVENT',
      `UID:${stamp(config.date)}@invitation-aldi-izza`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(config.date)}`,
      `DTEND:${stamp(config.end)}`,
      `SUMMARY:${escapeIcs(`Pernikahan ${config.groomShort} & ${config.brideShort}`)}`,
      `DESCRIPTION:${escapeIcs(`Akad Nikah: ${config.ceremony} | Resepsi: ${config.reception}`)}`,
      `LOCATION:${escapeIcs(locationText)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const url = URL.createObjectURL(new Blob([lines], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pernikahan-aldi-izzati.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
