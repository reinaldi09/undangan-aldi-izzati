import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, '.qa');
await fs.mkdir(output, { recursive: true });

const SECURITY_HEADERS = {
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self'; frame-src https://maps.google.com https://www.google.com; connect-src 'self' https://script.google.com https://script.googleusercontent.com https://docs.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
};

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, 'dist', '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(path.join(root, 'dist') + path.sep)) throw Error('Outside root');
    const data = await fs.readFile(file);
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME_TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (error) {
    console.log(req.url + ': ' + error.message);
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const basePort = server.address().port;
const url = `http://127.0.0.1:${basePort}/?to=Tamu%20Uji`;
console.log('Local HTTP status:', (await fetch(url)).status);

const mp3Res = await fetch(`http://127.0.0.1:${basePort}/assets/music.mp3`);
if (mp3Res.status !== 200) throw Error('music.mp3 missing');
console.log('PASS embedded music.mp3 served locally (' + mp3Res.headers.get('content-type') + ')');

const profile = await fs.mkdtemp(path.join(output, 'chrome-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });

let ws;
let nextId = 0;
const pending = new Map();
const errors = [];
const cspViolations = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function assert(condition, label) {
  if (!condition) throw new Error(label);
  console.log('PASS ' + label);
}

try {
  let port;
  for (let i = 0; i < 80; i++) {
    try {
      port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      break;
    } catch {
      await sleep(150);
    }
  }
  if (!port) throw Error('Chrome did not start');

  const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = tabs.find(tab => tab.type === 'page' && !tab.url.startsWith('chrome-extension:'));
  if (!page) throw Error('No Chrome page target');

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const call = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) call.reject(Error(msg.error.message));
      else call.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.text);
    } else if (msg.method === 'Log.entryAdded' && /Content Security Policy/i.test(msg.params.entry?.text || '')) {
      cspViolations.push(msg.params.entry.text);
    }
  };

  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };

  const screenshot = async name => {
    const result = await call('Page.captureScreenshot', { format: 'png' });
    await fs.writeFile(path.join(output, name + '.png'), Buffer.from(result.data, 'base64'));
  };

  await call('Page.enable');
  await call('Runtime.enable');
  await call('Log.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await call('Page.navigate', { url });
  await sleep(1200);
  await evaluate('document.fonts.ready.then(()=>true)');

  assert(await evaluate("document.querySelector('#guest').textContent==='Tamu Uji'"), 'guest name from link');
  assert(await evaluate("document.title==='Aldi & Izzati • Undangan Pernikahan'"), 'updated page title');
  assert(await evaluate("!/[❦✤]/.test(document.body.textContent)"), 'no legacy ornamental symbols remain');
  assert(await evaluate("document.querySelectorAll('svg.tanjak-svg').length>=24"), 'Tanjak vector icons present across all sections');
  assert(await evaluate("document.querySelectorAll('nav,.desktop,#music-dock,#youtube-player').length===0"), 'no nav bar or YouTube dock present');
  assert(await evaluate("document.querySelector('#music').getAttribute('src')==='assets/music.mp3'"), 'embedded local MP3 configured on audio element');
  assert(await evaluate("[...document.images].every(img=>!/(sinta|rama|gunungan|bl-1|br-1|faceless)/i.test(img.src))"), 'no Javanese or legacy character motifs displayed');
  assert(await evaluate("document.querySelectorAll('img[src=\"assets/groom-palembang.png\"]').length===3 && document.querySelectorAll('img[src=\"assets/bride-palembang.png\"]').length===3"), 'Palembang faceless couple PNGs present across Home, Couple, and merged Event');
  assert(await evaluate("document.querySelectorAll('img[src=\"assets/ampera-palembang.png\"]').length>=14"), 'architectural Palembang Ampera Bridge PNG present across all panels');
  assert(await evaluate("parseFloat(getComputedStyle(document.querySelector('#location .eyebrow')).fontSize)>=13.5"), 'section eyebrow headings enlarged to >=13.5px');

  await screenshot('cover-390');
  await evaluate("document.querySelector('#open').click()");
  await sleep(1100);

  assert(await evaluate("document.querySelector('#cover').hidden && !document.querySelector('#invitation').hidden"), 'open invitation');
  assert(await evaluate("document.querySelectorAll('.panel').length===11"), 'all 11 panels present');
  assert(await evaluate("!document.querySelector('#reception-section') && document.querySelector('#event').textContent.includes('Akad Nikah') && document.querySelector('#event').textContent.includes('Resepsi Pernikahan')"), 'Akad Nikah and Resepsi merged into 1 page');
  assert(await evaluate("Number(document.querySelector('#cd-days').textContent)>0 && document.querySelector('#calendar').textContent.trim()==='Save The Date'"), 'live countdown running and Save The Date button present');
  assert(await evaluate("document.querySelectorAll('#story-timeline .story-item').length===4 && document.querySelector('#story em')?.textContent==='support' && !document.querySelector('#story').textContent.includes('huruf miring')"), 'Our Love Story updated with italic support');
  assert(await evaluate("document.querySelector('[data-date-label]').textContent==='SABTU, 23 JANUARI 2027'"), 'updated wedding date label');
  assert(await evaluate("document.querySelector('#ceremony').textContent.includes('08.00 WIB') && document.querySelector('#reception').textContent.includes('10.00 WIB')"), 'updated ceremony and reception times');
  assert(await evaluate("document.querySelector('#map').href==='https://maps.app.goo.gl/2zjKESmNbYQRJLEe9'"), 'updated Google Maps link');
  assert(await evaluate("Boolean(document.querySelector('#groom').compareDocumentPosition(document.querySelector('#bride')) & Node.DOCUMENT_POSITION_FOLLOWING)"), 'groom appears before bride in couple section');
  assert(await evaluate("Boolean(document.querySelector('#groom-hosts').compareDocumentPosition(document.querySelector('#bride-hosts')) & Node.DOCUMENT_POSITION_FOLLOWING)"), 'groom family appears before bride family in thanks section');
  assert(await evaluate("document.querySelector('#groom-family').textContent.includes('\\n& Ibu Wiwin Gustianti, S.E.') && document.querySelector('#bride-family').textContent.includes('\\n& Ibu Prof. Dr. Elfita, M.Si.')"), 'mother names placed cleanly on their own line');
  assert(await evaluate("document.querySelector('#groom-ig')?.href==='https://www.instagram.com/reinaldiakbaar/' && document.querySelector('#groom-ig')?.textContent.trim()==='reinaldiakbaar'"), 'groom Instagram handle without @ present');
  assert(await evaluate("document.querySelector('#bride-ig')?.href==='https://www.instagram.com/zadhra16/' && document.querySelector('#bride-ig')?.textContent.trim()==='zadhra16'"), 'bride Instagram handle without @ present');
  assert(await evaluate("document.querySelector('#music-credit').textContent.includes('Muhammad Al Muqit') && document.querySelector('#music-credit').textContent.includes('Laa')"), 'music credit displayed cleanly');
  assert(await evaluate("document.querySelector('.watermark')?.textContent.trim()==='by gragihprojects'"), 'watermark by gragihprojects present');
  assert(await evaluate("!document.querySelector('#music-toggle').hidden && !!document.querySelector('#music-toggle svg')"), 'speaker control available');

  for (const width of [320, 390, 480, 1024]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 600 });
    await sleep(100);
    assert(await evaluate('document.documentElement.scrollWidth<=innerWidth'), `no horizontal overflow at ${width}px`);
    assert(await evaluate('document.querySelector("main").getBoundingClientRect().width<=480'), `phone-width layout at ${width}px`);
  }

  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const id of ['couple', 'story', 'event', 'location', 'rsvp-section', 'wishes', 'gift', 'thanks']) {
    await evaluate(`document.querySelector('#${id}').scrollIntoView({behavior:'instant'})`);
    await sleep(900);
    assert(await evaluate(`document.querySelector('#${id}').classList.contains('is-visible')`), `scroll reaches ${id}`);
  }

  // Prevent QA test submissions from writing dummy rows to the live Google Sheet
  await evaluate("window.WEDDING.apiUrl='';");

  await evaluate("document.querySelector('#rsvp-section').scrollIntoView({behavior:'instant'})");
  await sleep(300);
  await evaluate("(()=>{const f=document.querySelector('#rsvp-form');f.elements.attendance.value='Hadir';f.elements.attendance.dispatchEvent(new Event('change'));f.elements.guests.value='2';f.elements.note.value='InsyaAllah hadir';f.requestSubmit();})()");
  await sleep(300);
  assert(await evaluate("!document.querySelector('#rsvp-summary').hidden && document.querySelector('#rsvp-summary').textContent.includes('Tamu Uji')"), 'RSVP submits without login');

  await evaluate("document.querySelector('#wishes').scrollIntoView({behavior:'instant'})");
  await sleep(300);
  await evaluate("(()=>{const f=document.querySelector('#wish-form');f.elements.message.value='Barakallahu lakuma untuk Aldi & Izzati!';f.requestSubmit();})()");
  await sleep(300);
  assert(await evaluate("document.querySelector('#wish-list').textContent.includes('Barakallahu lakuma untuk Aldi & Izzati!') && Number((document.querySelector('#wish-count').textContent.match(/\\((\\d+)\\)/)||[])[1])>=1"), 'Ucapan & Doa displays live without login');

  assert(await evaluate("[...document.querySelectorAll('img')].every(img=>img.complete && img.naturalWidth>0)"), 'all decorative and couple images loaded');
  assert(await evaluate("[...document.querySelectorAll('#invitation svg.tanjak-svg')].every(svg=>{const r=svg.getBoundingClientRect();return r.width>0 && r.height>0;})"), 'all invitation Tanjak vector SVGs render with positive bounds');
  await evaluate("document.querySelector('#gift-toggle').click()");
  assert(await evaluate("!document.querySelector('#gift-details').hidden"), 'gift section expands');

  await evaluate("document.querySelector('#event').scrollIntoView({behavior:'instant'})");
  await sleep(200);
  assert(await evaluate("getComputedStyle(document.querySelector('#event .person')).animationPlayState==='running' && getComputedStyle(document.querySelector('#event .tl img')).animationPlayState==='running'"), 'visible characters and red florals animate');
  await evaluate("document.querySelector('#motion-toggle').click()");
  assert(await evaluate("getComputedStyle(document.querySelector('#event .person')).animationPlayState==='paused' && getComputedStyle(document.querySelector('#event .tl img')).animationPlayState==='paused'"), 'motion toggle pauses animation');
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(100);
  assert(await evaluate("getComputedStyle(document.querySelector('#event .person')).animationName==='none' && getComputedStyle(document.querySelector('#event .tl img')).animationName==='none'"), 'reduced-motion disables animations');

  assert(cspViolations.length === 0, 'zero Content-Security-Policy violations');
  assert(errors.length === 0, 'no JavaScript runtime errors');
  console.log('ALL E2E CHECKS PASSED.');
} finally {
  ws?.close();
  chrome.kill();
  server.close();
}
