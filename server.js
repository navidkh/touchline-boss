// Touchline Boss server: static files, saves in /data, optional password. No dependencies.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const DATA = process.env.DATA_DIR || '/data', PORT = +process.env.PORT || 8080, PASS = process.env.PASSWORD || '';
const VERSION = fs.readFileSync(path.join(__dirname, 'VERSION'), 'utf8').trim();
const files = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'web')).map(f => [f, fs.readFileSync(path.join(__dirname, 'web', f))]));
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
const packed = {}, tags = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, `W/"${crypto.createHash('sha1').update(v).digest('hex').slice(0, 16)}"`]));
fs.mkdirSync(DATA, { recursive: true });
const token = crypto.createHmac('sha256', PASS).update('touchline-boss').digest('hex');
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
const cookie = r => (/(?:^|; )tb=([^;]+)/.exec(r.headers.cookie || '') || [])[1] || '';
const body = (r, max) => new Promise((ok, no) => { const b = []; let n = 0; r.on('data', d => { if ((n += d.length) > max) { no(Error('too big')); r.destroy(); } else b.push(d); }); r.on('end', () => ok(Buffer.concat(b))); r.on('error', no); });
const login = m => `<!DOCTYPE html><html lang="en"><meta name="viewport" content="width=device-width"><title>Touchline Boss</title><link rel="apple-touch-icon" href="icon.png"><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#17613a;color:#fff;font:18px system-ui"><form method="post" action="login" style="display:grid;gap:14px;width:min(320px,88vw)"><h1 style="margin:0">Touchline Boss</h1><label for="p">Password</label><input id="p" name="p" type="password" autofocus autocomplete="current-password" style="font:inherit;padding:12px;border-radius:8px;border:0"><button style="font:inherit;font-weight:700;padding:12px;border-radius:8px;border:0">Sign in</button><p role="alert">${m}</p></form>`;
let fails = 0; setInterval(() => fails = 0, 6e4).unref();
http.createServer(async (q, s) => {
  const send = (c, b, h = {}) => { s.writeHead(c, { 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', ...h }); s.end(b); };
  try {
    const u = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
    if (u === 'health') return send(200, 'ok');
    if (PASS) {
      if (u === 'login' && q.method === 'POST') {
        if (fails > 10) return send(429, login('Too many tries. Wait a minute.'), { 'Content-Type': MIME.html });
        if (!same(new URLSearchParams((await body(q, 2000)).toString()).get('p') || '', PASS)) { fails++; return send(401, login('That password is wrong.'), { 'Content-Type': MIME.html }); }
        const tls = q.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        return send(303, '', { Location: './', 'Set-Cookie': `tb=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${tls}` });
      }
      if (!same(cookie(q), token) && !['icon.png', 'icon-192.png', 'icon.svg', 'manifest.json'].includes(u)) return u.startsWith('api/') ? send(401, '') : send(401, login(''), { 'Content-Type': MIME.html });
    }
    if (u === 'api/version') return send(200, VERSION, { 'Content-Type': 'text/plain' });
    const m = /^api\/save\/([123])$/.exec(u);
    if (m) {
      const f = path.join(DATA, `career${m[1]}.json`);
      if (q.method === 'GET') return fs.existsSync(f) ? send(200, fs.readFileSync(f), { 'Content-Type': 'application/json' }) : send(404, '');
      if (!q.headers['x-game']) return send(403, '');
      if (q.method === 'PUT') { const b = await body(q, 5e6); JSON.parse(b); fs.writeFileSync(f + '.tmp', b); if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); fs.renameSync(f + '.tmp', f); return send(204); }
      if (q.method === 'DELETE') { if (fs.existsSync(f)) fs.renameSync(f, f + '.bak'); return send(204); }
      return send(405, '');
    }
    if (!Object.hasOwn(files, u)) return send(404, 'Not found');
    const h = { 'Content-Type': MIME[u.split('.').pop()] || 'text/plain', ETag: tags[u] };
    if (q.headers['if-none-match'] === tags[u]) return send(304, undefined, h);
    const gz = /gzip/.test(q.headers['accept-encoding'] || '') && !/png$|woff2$/.test(u);
    send(200, gz ? packed[u] ||= zlib.gzipSync(files[u]) : files[u], gz ? { ...h, 'Content-Encoding': 'gzip' } : h);
  } catch (e) { console.error(e.message); if (!s.headersSent) send(400, 'Bad request'); }
}).listen(PORT, () => console.log(`Touchline Boss ${VERSION} on port ${PORT}${PASS ? ', password on' : ''}`));
for (const g of ['SIGTERM', 'SIGINT']) process.on(g, () => process.exit(0));
