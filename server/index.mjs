// Serves the built site (dist/) and the RSVP endpoint:  npm run build && npm start
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { createGzip } from 'node:zlib';
import { handleRsvp } from './rsvp.mjs';

const ROOT = path.resolve('dist');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', mp3: 'audio/mpeg' };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/rsvp') return await handleRsvp(req, res);
    let file = path.resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
    let s = await stat(file).catch(() => null);
    if (s?.isDirectory()) { file = path.join(file, 'index.html'); s = await stat(file).catch(() => null); }
    if (!s) { res.writeHead(404).end('Not found'); return; }
    const hashed = url.pathname.startsWith('/assets/');
    const zip = /\.(js|css|html|json|svg)$/.test(file) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream',
      ...(zip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : { 'Content-Length': s.size }),
      'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : /\.(webp|png|jpe?g)$/i.test(file) ? 'public, max-age=86400' : 'no-cache',
    });
    const stream = createReadStream(file);
    (zip ? stream.pipe(createGzip()) : stream).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
}).listen(process.env.PORT || 3000, () => console.log(`Mermaid kingdom open on http://localhost:${process.env.PORT || 3000}`));
