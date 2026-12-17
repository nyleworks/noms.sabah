// Serves dist/ like Cloudflare Pages would: clean URLs (/about → about.html) and the headers from dist/_headers,
// so CSP problems show up locally. Usage: node scripts/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve('dist');
const port = Number(process.argv[2] ?? 4321);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

// Parse _headers: "/pattern" lines followed by indented "Name: value" lines.
const rules = [];
for (const line of fs.readFileSync(path.join(root, '_headers'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  if (!/^\s/.test(line)) rules.push({ re: new RegExp('^' + line.trim().replace(/\*/g, '.*') + '$'), headers: [] });
  else rules.at(-1)?.headers.push(line.trim().split(/:\s(.*)/s).slice(0, 2));
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let p = decodeURIComponent(url.pathname);
  const candidates = p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
  const file = candidates.map((c) => path.join(root, c)).find((f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile());
  for (const r of rules) if (r.re.test(p)) for (const [k, v] of r.headers) res.setHeader(k, v);
  if (!file) {
    res.writeHead(404, { 'Content-Type': types['.html'] });
    return res.end(fs.readFileSync(path.join(root, '404.html')));
  }
  const type = types[path.extname(file)] ?? 'application/octet-stream';
  const compress = /text|json|xml|svg|javascript/.test(type) && /\bbr\b/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(200, { 'Content-Type': type, ...(compress ? { 'Content-Encoding': 'br', Vary: 'Accept-Encoding' } : {}) });
  (compress ? fs.createReadStream(file).pipe(zlib.createBrotliCompress()) : fs.createReadStream(file)).pipe(res);
}).listen(port, () => console.log(`Serving dist on http://localhost:${port}`));
