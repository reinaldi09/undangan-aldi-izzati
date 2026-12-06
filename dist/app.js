const c = window.WEDDING;
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const setText = (selector, value) => all(selector).forEach(el => { el.textContent = value ?? ''; });
const date = new Date(c.date);
const formatDate = options => new Intl.DateTimeFormat('id-ID', { ...options, timeZone:'Asia/Jakarta' }).format(date);
document.title = `${c.groomShort} & ${c.brideShort} • Undangan Pernikahan`;
all('[data-names]').forEach(el => el.replaceChildren(document.createTextNode(c.groomShort), Object.assign(document.createElement('i'), {textContent:'&'}), document.createTextNode(c.brideShort)));
setText('#monogram', `${c.groomShort.charAt(0)}${c.brideShort.charAt(0)}`);
setText('[data-date-label]', formatDate({weekday:'long', day:'numeric', month:'long', year:'numeric'}).toUpperCase());
setText('[data-day]', formatDate({weekday:'long'}));
setText('[data-short-date]', formatDate({day:'2-digit', month:'2-digit', year:'2-digit'}).replaceAll('/', '.'));
for (const [id,key] of Object.entries({'bride':'bride','groom':'groom','bride-family':'brideFamily','groom-family':'groomFamily','bride-address':'brideAddress','groom-address':'groomAddress','ceremony':'ceremony','reception':'reception','bride-city':'brideCity','groom-city':'groomCity','bride-hosts':'brideHosts','groom-hosts':'groomHosts'})) setText(`#${id}`, c[key]);
setText('[data-venue]', c.venue); setText('[data-address]', c.address);
setText('[data-reception-venue]', c.receptionVenue || c.venue);
setText('[data-reception-address]', c.receptionAddress || c.address);
$('#map').href = c.mapUrl;
const guest = new URLSearchParams(location.search).get('to');
if (guest) { $('#guest').textContent = guest; $('#rsvp').elements.name.value = guest; }

// Red floral layers frame Palembang's Ampera icon and a songket-inspired border.
all('.art').forEach((el, index) => {
  const layers = [['tl','tl'],['tr','tr'],['tl-2','tl-leaf sway'],['tr-2','tr-leaf sway right'],['bl-3','bl-front sway'],['br-3','br-front sway right'],['bl-2','bl'],['br-2','br']];
  for (const [file,classes] of layers) {
    const layer = document.createElement('div'); layer.className = `art-layer ${classes}`;
    const img = document.createElement('img'); img.src = `assets/${file}.webp`; img.alt = ''; img.decoding = 'async';
    if (index > 0) img.loading = 'lazy'; layer.append(img); el.append(layer);
  }
  const bridge = document.createElement('img'); bridge.src = 'assets/ampera.svg'; bridge.alt = ''; bridge.className = 'ampera-footer'; bridge.loading = index ? 'lazy' : 'eager'; el.append(bridge);
  const border = document.createElement('span'); border.className = 'songket-border'; el.append(border);
  for (let i=0; i<9; i++) {
    const spark = document.createElement('span'); spark.className = 'spark';
    spark.style.cssText = `--x:${12+(i*23)%78}%;--y:${15+(i*17)%70}%;--duration:${6+i%4}s;--delay:-${i*1.3}s;`;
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
    const progress = Math.max(-1, Math.min(1, (innerHeight/2-box.top-box.height/2)/innerHeight));
    panel.style.setProperty('--parallax', `${progress*16}px`);
    panel.style.setProperty('--card-tilt', `${progress*-4}deg`);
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
  }, {threshold:0.08});
  all('.reveal').forEach(el => revealObserver.observe(el));
  const panelObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-visible', entry.isIntersecting);
      if (entry.isIntersecting) activePanels.add(entry.target); else activePanels.delete(entry.target);
    }
    scheduleDepth();
  });
  all('.panel').forEach(el => panelObserver.observe(el));
} else { all('.panel').forEach(el => {el.classList.add('is-visible'); activePanels.add(el);}); }
window.addEventListener('scroll', scheduleDepth, {passive:true});
window.addEventListener('resize', scheduleDepth, {passive:true});
document.addEventListener('visibilitychange', () => {document.body.classList.toggle('page-inactive',document.hidden); scheduleDepth();});
setMotion(motionEnabled);

$('#open').onclick = () => {
  $('#open').disabled = true;
  window.invitationMusic.start();
  $('#cover').classList.add('opening');
  setTimeout(() => {
    $('#cover').hidden = true; $('#invitation').hidden = false;
    window.scrollTo({top:0, behavior:'instant'});
    const heading = $('#home .names'); heading.tabIndex = -1; heading.focus({preventScroll:true});
    scheduleDepth();
  }, motionEnabled ? 650 : 0);
};

// Load the online map only when its section is near the screen.
function loadMap() { if (!$('#map-embed').getAttribute('src')) $('#map-embed').src = `https://maps.google.com/maps?q=${encodeURIComponent(c.mapQuery || c.venue+' '+c.address)}&output=embed`; }
if ('IntersectionObserver' in window) {
  const mapObserver = new IntersectionObserver(entries => {if (entries.some(entry => entry.isIntersecting)) {loadMap(); mapObserver.disconnect();}}, {rootMargin:'300px'});
  mapObserver.observe($('#location'));
} else loadMap();

const storageKey = 'maroon-wedding-wishes';
let wishes = [];
try { const data = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(data)) wishes = data.filter(w => w && ['name','attendance','message'].every(key => typeof w[key] === 'string')); } catch {}
function renderWishes() {
  $('#wish-list').replaceChildren();
  for (const wish of wishes.slice(-20).reverse()) {
    const article = document.createElement('article'); article.className = 'wish';
    for (const [tag,value] of [['strong',wish.name],['small',wish.attendance],['p',wish.message]]) { const child = document.createElement(tag); child.textContent = value; article.append(child); }
    $('#wish-list').append(article);
  }
}
renderWishes();
$('#rsvp').onsubmit = event => {
  event.preventDefault(); const form = event.currentTarget;
  const entry = {name:form.elements.name.value.trim(),attendance:form.elements.attendance.value,message:form.elements.message.value.trim()};
  if (!entry.name || !entry.message) {$('#form-status').textContent = 'Mohon isi nama dan ucapan.'; return;}
  try {localStorage.setItem(storageKey, JSON.stringify([...wishes,entry])); wishes.push(entry); renderWishes(); form.elements.message.value = ''; $('#form-status').textContent = 'Terima kasih. Ucapan tersimpan di perangkat ini.';}
  catch {$('#form-status').textContent = 'Penyimpanan perangkat tidak tersedia. Ucapan belum disimpan.';}
};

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
  for (const [tag,value,cls] of [['strong',account.bank,''],['p',account.number,'account-number'],['p',account.name,'']]) {const el=document.createElement(tag); el.textContent=value; el.className=cls; card.append(el);}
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

$('#calendar').onclick = () => {
  const stamp = value => new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const escape = value => value.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(',','\\,').replaceAll(';','\\;');
  const locationText = [c.venue, c.address].filter(Boolean).join(', ');
  const text = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Maroon Invitation//ID','BEGIN:VEVENT',`UID:${stamp(c.date)}@maroon-invitation`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(c.date)}`,`DTEND:${stamp(c.end)}`,`SUMMARY:${escape('Pernikahan '+c.groomShort+' & '+c.brideShort)}`,`LOCATION:${escape(locationText)}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([text], {type:'text/calendar;charset=utf-8'}));
  const link = document.createElement('a'); link.href = url; link.download = 'pernikahan.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
};
