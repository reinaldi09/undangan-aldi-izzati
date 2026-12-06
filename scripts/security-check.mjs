import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IGNORE_DIRS = new Set(['.git', '.qa', 'node_modules']);
const TEXT_EXTS = new Set(['.html', '.js', '.mjs', '.gs', '.css', '.svg', '.json', '.toml', '.yml', '.yaml', '.md', '.csv', '.cmd', '']);

const SECRET_PATTERNS = [
  { name: 'AWS Access Key', re: /AKIA[0-9A-Z]{16}/g },
  { name: 'GitHub Token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|github_pat_[A-Za-z0-9_]{20,}/g },
  { name: 'OpenAI Key/Project', re: /\bsk-[A-Za-z0-9]{20,}\b|\bappgprj_[A-Za-z0-9]+/g },
  { name: 'Private Key Block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { name: 'Hardcoded Secret Assignment', re: /\b(?:api[_-]?key|secret|password|bearer)\s*[:=]\s*['"][^'"]{8,}['"]/gi },
];

const UNSAFE_DOM_PATTERNS = [
  { name: 'innerHTML assignment', re: /\.innerHTML\s*=/g },
  { name: 'outerHTML assignment', re: /\.outerHTML\s*=/g },
  { name: 'insertAdjacentHTML', re: /\.insertAdjacentHTML\s*\(/g },
  { name: 'document.write', re: /document\.write\s*\(/g },
  { name: 'eval()', re: /\beval\s*\(/g },
  { name: 'new Function()', re: /new\s+Function\s*\(/g },
];

const findings = [];

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

const allFiles = await walk(root);

// 1. Secret & credential scan across entire repo
for (const file of allFiles) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  if (rel === 'scripts/security-check.mjs') continue;
  const ext = path.extname(file);
  if (!TEXT_EXTS.has(ext) && path.basename(file) !== '_headers') continue;
  const content = await fs.readFile(file, 'utf8');
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(content)) findings.push(`SECRET [${name}] detected in ${rel}`);
    re.lastIndex = 0;
  }
}

// 2. Frontend XSS sink scan across dist/js and dist/index.html
for (const file of allFiles) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  if (!rel.startsWith('dist/') || (!rel.endsWith('.js') && !rel.endsWith('.html'))) continue;
  const content = await fs.readFile(file, 'utf8');
  for (const { name, re } of UNSAFE_DOM_PATTERNS) {
    if (re.test(content)) findings.push(`XSS SINK [${name}] detected in ${rel}`);
    re.lastIndex = 0;
  }
}

// 3. External target="_blank" link hygiene
const indexHtml = await fs.readFile(path.join(root, 'dist/index.html'), 'utf8');
const blankLinks = [...indexHtml.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];
for (const [tag] of blankLinks) {
  if (!/rel="[^"]*noopener[^"]*noreferrer[^"]*"/.test(tag)) {
    findings.push(`LINK HYGIENE: target="_blank" missing rel="noopener noreferrer": ${tag}`);
  }
}

// 4. Required HTTP security headers across deployment configs
const requiredHeaders = [
  'Content-Security-Policy',
  'X-Frame-Options',
  'X-Content-Type-Options',
  'Permissions-Policy',
  'Referrer-Policy',
  'Strict-Transport-Security',
];
for (const cfg of ['dist/_headers', 'vercel.json', 'netlify.toml']) {
  const text = await fs.readFile(path.join(root, cfg), 'utf8');
  for (const header of requiredHeaders) {
    if (!text.includes(header)) findings.push(`HEADER MISSING [${header}] in ${cfg}`);
  }
}

// 5. Apps Script security controls verification
const gas = await fs.readFile(path.join(root, 'backend/google-apps-script.gs'), 'utf8');
for (const guard of ['MAX_PAYLOAD_BYTES', 'sanitizeCell', 'LockService', 'CacheService', 'ALLOWED_ATTENDANCE']) {
  if (!gas.includes(guard)) findings.push(`APPS SCRIPT MISSING GUARD [${guard}]`);
}

if (findings.length) {
  console.error('SECURITY CHECK FAILED:\n- ' + findings.join('\n- '));
  process.exit(1);
}

console.log(`PASS security:check — scanned ${allFiles.length} files, 0 secrets, 0 XSS sinks, all security headers & Apps Script guards verified.`);
