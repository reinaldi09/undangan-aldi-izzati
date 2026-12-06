import assert from 'node:assert/strict';
import { initMusicController } from '../dist/js/music.js';

function createFixture({ playReject = false } = {}) {
  const nodes = new Map();
  function element(id = '') {
    const attrs = new Map();
    const classes = new Set();
    const listeners = {};
    return {
      id,
      hidden: id === 'music-toggle',
      src: '',
      title: '',
      textContent: '',
      plays: 0,
      pauses: 0,
      classList: {
        toggle(cls, force) {
          if (force) classes.add(cls);
          else classes.delete(cls);
        },
        contains(cls) { return classes.has(cls); },
      },
      listeners,
      setAttribute(k, v) { attrs.set(k, v); },
      getAttribute(k) { return attrs.get(k); },
      addEventListener(k, fn) { listeners[k] = fn; },
      pause() {
        this.pauses++;
        if (listeners.pause) listeners.pause();
      },
      play() {
        this.plays++;
        if (playReject) return Promise.reject(new Error('Autoplay blocked'));
        if (listeners.playing) listeners.playing();
        return Promise.resolve();
      },
    };
  }

  ['music-toggle', 'music', 'music-credit'].forEach(id => nodes.set(`#${id}`, element(id)));
  const doc = {
    hidden: false,
    listeners: {},
    querySelector: selector => nodes.get(selector) || null,
    addEventListener(k, fn) { this.listeners[k] = fn; },
  };
  const win = {
    listeners: {},
    addEventListener(k, fn) { this.listeners[k] = fn; },
  };
  const config = {
    musicUrl: 'assets/music.mp3',
    musicTitle: 'Wedding Nasheed — Muhammad Al Muqit',
    musicCredit: 'Wedding Nasheed — Muhammad Al Muqit (Credit: Laa)',
  };

  const controller = initMusicController(config, doc, win);
  return { nodes, doc, win, controller };
}

// 1. Embedded MP3 configuration, credit display, toggle, and tab auto-pause.
{
  const f = createFixture();
  const audio = f.nodes.get('#music');
  const toggle = f.nodes.get('#music-toggle');
  const credit = f.nodes.get('#music-credit');

  assert.equal(audio.src, 'assets/music.mp3');
  assert.match(credit.textContent, /Muhammad Al Muqit/);
  assert.match(credit.textContent, /Laa/);

  f.controller.start();
  assert.equal(toggle.hidden, false);
  assert.equal(audio.plays, 1);
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.classList.contains('is-playing'), true);

  toggle.onclick();
  assert.equal(audio.pauses, 1);
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');

  toggle.onclick();
  assert.equal(audio.plays, 2);
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');

  f.doc.hidden = true;
  f.doc.listeners.visibilitychange();
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
}

// 2. Graceful handling when browser blocks autoplay.
{
  const f = createFixture({ playReject: true });
  f.controller.start();
  await Promise.resolve();
  const toggle = f.nodes.get('#music-toggle');
  assert.equal(toggle.hidden, false);
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
}

console.log('PASS tests/music.test.mjs — embedded audio, credit, toggle, tab auto-pause, and autoplay fallback.');
