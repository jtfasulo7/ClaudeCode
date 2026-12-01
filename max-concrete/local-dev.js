// Local dev server (NOT named server.js on purpose: Vercel would deploy it as a Node app): serves the static page (with clean URLs, like Vercel) and
// runs api/submit-lead.js with a Vercel-style req/res shim.
//   npm run dev   →  http://localhost:3100
// Reads GHL_WEBHOOK_URL from .env.local if present.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from './api/submit-lead.js';
import reviewHandler from './api/submit-review.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 3100;

const envFile = join(ROOT, '.env.local');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const PUBLIC = new Set(['index.html', 'privacy.html', 'terms.html', 'review.html']);

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/submit-lead' || url.pathname === '/api/submit-review') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try { req.body = raw ? JSON.parse(raw) : null; } catch { req.body = null; }
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); return res; };
    return (url.pathname === '/api/submit-review' ? reviewHandler : handler)(req, res);
  }

  let p = url.pathname === '/' ? 'index.html' : normalize(url.pathname).replace(/^[\\/]+/, '');
  if (!extname(p)) p += '.html';
  const rel = p.replace(/\\/g, '/');
  const allowed = PUBLIC.has(p) || rel.startsWith('images/') || rel.startsWith('fonts/');
  if (allowed) {
    try {
      const data = await readFile(join(ROOT, p));
      res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' });
      return res.end(data);
    } catch { /* fall through to 404 */ }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
}).listen(PORT, () => {
  console.log(`Max Concrete → http://localhost:${PORT}`);
  console.log(process.env.GHL_WEBHOOK_URL ? 'GHL webhook: set' : 'GHL webhook: NOT set — leads are logged here, not sent to GHL');
});
