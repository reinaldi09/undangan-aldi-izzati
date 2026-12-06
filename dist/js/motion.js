import { $, all } from './dom.js';

export function initFloralArtAndMotion() {
  // Build layered maroon florals, architectural Ampera footer, songket band, and ambient sparks.
  all('.art').forEach((el, index) => {
    const layers = [
      ['tl', 'tl canopy-sway'],
      ['tr', 'tr canopy-sway right'],
      ['tl-2', 'tl-leaf sway'],
      ['tr-2', 'tr-leaf sway right'],
      ['bl-3', 'bl-front sway'],
      ['br-3', 'br-front sway right'],
      ['bl-2', 'bl base-sway'],
      ['br-2', 'br base-sway right'],
    ];

    for (const [file, classes] of layers) {
      const layer = document.createElement('div');
      layer.className = `art-layer ${classes}`;
      const bloom = document.createElement('div');
      bloom.className = 'art-bloom';
      const img = document.createElement('img');
      img.src = `assets/${file}.webp`;
      img.alt = '';
      img.decoding = 'async';
      if (index > 0) img.loading = 'lazy';
      bloom.append(img);
      layer.append(bloom);
      el.append(layer);
    }

    const bridge = document.createElement('img');
    bridge.src = 'assets/ampera-palembang.png';
    bridge.alt = '';
    bridge.className = 'ampera-footer';
    bridge.loading = index ? 'lazy' : 'eager';
    el.append(bridge);

    const border = document.createElement('span');
    border.className = 'songket-border';
    el.append(border);

    for (let i = 0; i < 9; i++) {
      const spark = document.createElement('span');
      spark.className = 'spark';
      // Use CSSOM setProperty instead of cssText so strict CSP style-src 'self' holds.
      spark.style.setProperty('--x', `${12 + (i * 23) % 78}%`);
      spark.style.setProperty('--y', `${15 + (i * 17) % 70}%`);
      spark.style.setProperty('--duration', `${6 + i % 4}s`);
      spark.style.setProperty('--delay', `-${i * 1.3}s`);
      el.append(spark);
    }
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motionEnabled = !reducedMotion.matches;
  const motionButton = $('#motion-toggle');
  const activePanels = new Set();
  let framePending = false;

  function updateDepth() {
    framePending = false;
    if (!motionEnabled || document.hidden) return;
    for (const panel of activePanels) {
      const box = panel.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, (window.innerHeight / 2 - box.top - box.height / 2) / window.innerHeight));
      panel.style.setProperty('--parallax', `${progress * 16}px`);
      panel.style.setProperty('--card-tilt', `${progress * -4}deg`);
    }
  }

  function scheduleDepth() {
    if (!framePending && motionEnabled) {
      framePending = true;
      requestAnimationFrame(updateDepth);
    }
  }

  function setMotion(enabled) {
    motionEnabled = enabled && !reducedMotion.matches;
    document.body.classList.toggle('motion-paused', !motionEnabled);
    if (motionButton) {
      motionButton.setAttribute('aria-pressed', String(motionEnabled));
      motionButton.setAttribute('aria-label', motionEnabled ? 'Jeda animasi' : 'Aktifkan animasi');
      motionButton.title = reducedMotion.matches
        ? 'Animasi dinonaktifkan sesuai pengaturan perangkat'
        : motionButton.getAttribute('aria-label');
    }
    scheduleDepth();
  }

  if (motionButton) motionButton.onclick = () => setMotion(!motionEnabled);
  reducedMotion.addEventListener('change', () => setMotion(!reducedMotion.matches));

  if ('IntersectionObserver' in window) {
    document.body.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08 });
    all('.reveal').forEach(el => revealObserver.observe(el));

    const panelObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
        if (entry.isIntersecting) activePanels.add(entry.target);
        else activePanels.delete(entry.target);
      }
      scheduleDepth();
    });
    all('.panel').forEach(el => panelObserver.observe(el));
  } else {
    all('.panel').forEach(el => {
      el.classList.add('is-visible');
      activePanels.add(el);
    });
  }

  window.addEventListener('scroll', scheduleDepth, { passive: true });
  window.addEventListener('resize', scheduleDepth, { passive: true });
  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('page-inactive', document.hidden);
    scheduleDepth();
  });

  setMotion(motionEnabled);
  return {
    isMotionEnabled: () => motionEnabled,
    scheduleDepth,
  };
}
