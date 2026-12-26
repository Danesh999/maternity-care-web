const http = require('http');
const fs = require('fs');
const path = require('path');
const { handleApiRequest } = require('./backend/core');

const ROOT = __dirname;
const PORT = parseInt(process.env.PORT || '8090', 10);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function readRequestBody(req) {
  return new Promise(function (resolve, reject) {
    let data = '';
    req.on('data', function (chunk) {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', function () { resolve(data); });
    req.on('error', reject);
  });
}

const server = http.createServer(async function (req, res) {
  try {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = parsedUrl.pathname;

    if (pathname.startsWith('/api/') || pathname === '/api' || pathname.startsWith('/.netlify/functions/api')) {
      const rawBody = ['POST', 'PUT', 'PATCH', 'DELETE'].indexOf(req.method) !== -1
        ? await readRequestBody(req)
        : '';
      const query = {};
      parsedUrl.searchParams.forEach(function (v, k) { query[k] = v; });

      const apiRes = await handleApiRequest({
        method: req.method,
        path: pathname,
        query: query,
        headers: req.headers,
        body: rawBody
      });

      res.writeHead(apiRes.status, apiRes.headers);
      res.end(apiRes.status === 204 ? '' : JSON.stringify(apiRes.body));
      return;
    }

    const rel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    const blockedPrefixes = [
      path.resolve(ROOT, 'backend'),
      path.resolve(ROOT, 'data'),
      path.resolve(ROOT, 'netlify'),
      path.resolve(ROOT, 'node_modules')
    ];

    if (
      !full.startsWith(ROOT) ||
      blockedPrefixes.some(function (p) { return full.startsWith(p); }) ||
      !fs.existsSync(full) ||
      fs.statSync(full).isDirectory()
    ) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ code: 'SERVER_ERROR', message: err.message || 'Server error' }));
  }
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', function () {
    console.log('Maternity Care server running at http://localhost:' + PORT);
  });
}

module.exports = server;
