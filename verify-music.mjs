import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const code = fs.readFileSync(new URL('./dist/music.js', import.meta.url), 'utf8');

function fixture({ playReject = false } = {}) {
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
      pause() { this.pauses++; if (listeners.pause) listeners.pause(); },
      play() {
        this.plays++;
        if (playReject) return Promise.reject(new Error('Autoplay blocked'));
        if (listeners.playing) listeners.playing();
        return Promise.resolve();
      },
    };
  }
  ['music-toggle', 'music', 'music-credit'].forEach(id => nodes.set('#' + id, element(id)));
  const doc = {
    hidden: false,
    listeners: {},
    querySelector: s => nodes.get(s) || null,
    addEventListener(k, fn) { this.listeners[k] = fn; },
  };
  const context = {
    document: doc,
    addEventListener(k, fn) { this['on_' + k] = fn; },
    WEDDING: {
      musicUrl: 'assets/music.mp3',
      musicTitle: 'Wedding Nasheed — Muhammad Al Muqit',
      musicCredit: 'Wedding Nasheed — Muhammad Al Muqit (Credit: Laa)',
    },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(code, context);
  return {
    nodes,
    doc,
    context,
    start: context.invitationMusic.start,
    stop: context.invitationMusic.stop,
  };
}

// 1. Embedded MP3 configuration, credit display, play/pause toggle, and tab auto-pause.
{
  const f = fixture();
  const audio = f.nodes.get('#music');
  const toggle = f.nodes.get('#music-toggle');
  const credit = f.nodes.get('#music-credit');

  assert.equal(audio.src, 'assets/music.mp3');
  assert.match(credit.textContent, /Muhammad Al Muqit/);
  assert.match(credit.textContent, /Laa/);

  f.start();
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
  const f = fixture({ playReject: true });
  f.start();
  await Promise.resolve();
  const toggle = f.nodes.get('#music-toggle');
  assert.equal(toggle.hidden, false);
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
}

console.log('PASS: embedded local audio playback, music credit, speaker toggle, tab auto-pause, and autoplay fallback.');
