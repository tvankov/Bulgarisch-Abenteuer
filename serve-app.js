const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const host = '127.0.0.1';
const port = 43167;
const appFile = path.join(__dirname, 'outputs', 'index.html');

http.createServer((request, response) => {
  const clip = new URL(request.url, `http://${host}:${port}`).pathname.match(/^\/audio\/([0-9a-f]{12})\.mp3$/);
  if (request.method === 'GET' && clip) {
    fs.readFile(path.join(__dirname, 'outputs', 'audio', `${clip[1]}.mp3`), (error, data) => {
      if (error) { response.writeHead(404); response.end(); return; }
      response.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': data.length });
      response.end(data);
    });
    return;
  }

  if (request.method !== 'GET' || !['/', '/index.html'].includes(new URL(request.url, `http://${host}:${port}`).pathname)) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  fs.createReadStream(appFile)
    .on('error', () => {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Could not load the learning app.');
    })
    .pipe(response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    }));
}).listen(port, host);
