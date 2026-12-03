// Local preview that mimics Vercel: static files from /public and /api/chat. Run: npm run dev
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import handler from './api/chat.js';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/chat') {
    let body = ''; for await (const c of req) body += c;
    req.body = body ? JSON.parse(body) : {};
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
    return handler(req, res);
  }
  const p = normalize(join('public', url.pathname === '/' ? 'index.html' : url.pathname));
  if (!p.startsWith('public')) return res.writeHead(403).end();
  try { const f = await readFile(p); res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }).end(f); }
  catch { res.writeHead(404).end('Not found'); }
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
