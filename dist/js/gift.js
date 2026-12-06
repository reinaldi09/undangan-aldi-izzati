import { $, setText } from './dom.js';

export function initWeddingGift(config) {
  const toggleBtn = $('#gift-toggle');
  const detailsEl = $('#gift-details');
  const bankListEl = $('#bank-list');
  const statusEl = $('#gift-status');
  if (!toggleBtn || !detailsEl || !bankListEl) return;

  toggleBtn.onclick = () => {
    const expanded = toggleBtn.getAttribute('aria-expanded') !== 'true';
    toggleBtn.setAttribute('aria-expanded', String(expanded));
    detailsEl.hidden = !expanded;
  };

  const accounts = (config.giftAccounts || []).filter(account => account.number && account.name && account.bank);
  if (!accounts.length) {
    const note = document.createElement('p');
    note.textContent = 'Informasi rekening akan ditambahkan oleh mempelai.';
    bankListEl.append(note);
  }

  for (const account of accounts) {
    const card = document.createElement('article');
    card.className = 'bank-card';
    for (const [tag, value, cls] of [
      ['strong', account.bank, ''],
      ['p', account.number, 'account-number'],
      ['p', account.name, ''],
    ]) {
      const el = document.createElement(tag);
      el.textContent = value;
      if (cls) el.className = cls;
      card.append(el);
    }

    const button = document.createElement('button');
    button.textContent = 'Salin Nomor Rekening';
    button.onclick = async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(String(account.number));
        statusEl.textContent = 'Nomor rekening berhasil disalin.';
      } catch {
        const number = card.querySelector('.account-number');
        const range = document.createRange();
        range.selectNodeContents(number);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        statusEl.textContent = 'Pilih Salin pada nomor yang disorot, atau tekan lama nomor rekening.';
      }
    };
    card.append(button);
    bankListEl.append(card);
  }

  setText('#gift-address', config.giftAddress ? `Alamat pengiriman hadiah\n${config.giftAddress}` : '');
}
