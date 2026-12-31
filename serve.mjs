// Serves site/ on this computer, the way GitHub Pages serves it.
// usage: node serve.mjs        then open http://localhost:4173/      (or: npm start)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };

export function serve(port = 4173, folder = SITE) {      // `folder`: another folder to serve instead, as test/scene-shots.mjs does with scene/
  const server = http.createServer((request, response) => {
    let file = path.join(folder, decodeURIComponent(request.url.split('?')[0]));
    if (file.endsWith(path.sep)) file = path.join(file, 'index.html');
    if (!file.startsWith(folder) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404, { 'content-type': TYPES['.html'] });
      return response.end(fs.readFileSync(path.join(SITE, '404.html')));
    }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(+process.env.PORT || 4173);
  console.log(`동갑내기: ${url}`);
}
