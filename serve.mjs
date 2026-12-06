import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server = http.createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    const relative = path.relative(root,file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {res.writeHead(403); res.end(); return;}
    const data = await fs.readFile(file);
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream','Referrer-Policy':'strict-origin-when-cross-origin','Cache-Control':'no-cache'}); res.end(data);
  } catch {res.writeHead(404);res.end('Not found');}
});
server.on('error', error => {console.error(error.code === 'EADDRINUSE' ? 'Port 5173 is in use. Stop the other preview first.' : error.message); process.exitCode=1;});
server.listen(5173,'127.0.0.1',()=>console.log('Open http://localhost:5173 in your browser. Keep this window open. Press Ctrl+C to stop.'));
