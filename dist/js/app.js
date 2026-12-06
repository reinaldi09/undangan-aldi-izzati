import { $, all, setText, safeHttpsUrl } from './dom.js';
import { initGuestPersonalization } from './guest.js';
import { initStoryTimeline } from './story.js';
import { initCountdownAndCalendar } from './countdown.js';
import { initFloralArtAndMotion } from './motion.js';
import { initMusicController } from './music.js';
import { initRsvpForm } from './rsvp.js';
import { initWishesBoard } from './wishes.js';
import { initWeddingGift } from './gift.js';

const config = window.WEDDING;
const weddingDate = new Date(config.date);
const formatDate = options => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'Asia/Jakarta' }).format(weddingDate);

function hydrateMetadataAndCopy() {
  document.title = `${config.groomShort} & ${config.brideShort} • Undangan Pernikahan`;
  all('[data-names]').forEach(el => el.replaceChildren(
    document.createTextNode(config.groomShort),
    Object.assign(document.createElement('i'), { textContent: '&' }),
    document.createTextNode(config.brideShort),
  ));

  setText('#monogram', `${config.groomShort.charAt(0)}${config.brideShort.charAt(0)}`);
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
  })) {
    setText(`#${id}`, config[key]);
  }

  setText('[data-venue]', config.venue);
  setText('[data-address]', config.address);

  const mapLink = $('#map');
  const safeMap = safeHttpsUrl(config.mapUrl);
  if (mapLink && safeMap) mapLink.href = safeMap;

  function setInstagram(selector, handle) {
    const el = $(selector);
    if (!el) return;
    const clean = String(handle || '').replace(/^@+/, '').trim();
    if (!clean || !/^[a-zA-Z0-9._]{1,30}$/.test(clean)) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.href = `https://www.instagram.com/${encodeURIComponent(clean)}/`;
    const span = el.querySelector('span');
    if (span) span.textContent = clean;
  }

  setInstagram('#groom-ig', config.groomInstagram);
  setInstagram('#bride-ig', config.brideInstagram);
}

function initLazyMap() {
  const iframe = $('#map-embed');
  const locationSection = $('#location');
  if (!iframe || !locationSection) return;

  function loadMap() {
    if (!iframe.getAttribute('src')) {
      const query = config.mapQuery || `${config.venue} ${config.address}`;
      iframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
    }
  }

  if ('IntersectionObserver' in window) {
    const mapObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        loadMap();
        mapObserver.disconnect();
      }
    }, { rootMargin: '300px' });
    mapObserver.observe(locationSection);
  } else {
    loadMap();
  }
}

function initCoverOpen(music, motion) {
  const openBtn = $('#open');
  if (!openBtn) return;

  openBtn.onclick = () => {
    openBtn.disabled = true;
    music.start();
    $('#cover').classList.add('opening');
    setTimeout(() => {
      $('#cover').hidden = true;
      $('#invitation').hidden = false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      const heading = $('#home .names');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      motion.scheduleDepth();
    }, motion.isMotionEnabled() ? 650 : 0);
  };
}

hydrateMetadataAndCopy();
initGuestPersonalization(config);
initStoryTimeline(config);
initCountdownAndCalendar(config, weddingDate);
const music = initMusicController(config);
const motion = initFloralArtAndMotion();
initCoverOpen(music, motion);
initLazyMap();
initRsvpForm(config);
initWishesBoard(config);
initWeddingGift(config);
