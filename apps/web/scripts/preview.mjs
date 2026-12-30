/**
 * Serves the production build on this computer the way a real server would: Traditional Chinese
 * at / and English at /en/. `ng serve` runs one language at a time, so use this to try switching
 * languages. Run it with `npm run preview`, which builds the site first.
 */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer, request as sendRequest } from 'node:http';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const PORT = Number(process.env.PORT ?? 4300);

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(WEB, 'dist/web/browser');
/** The same API as the dev server's proxy. */
const API = JSON.parse(readFileSync(join(WEB, 'proxy.conf.json'), 'utf8'))['/api'].target;

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

/** Text shrinks to about a third; the favicon hardly does. */
const COMPRESSIBLE = new Set(['.css', '.html', '.js', '.svg']);

createServer((request, response) => {
  const { pathname, search } = new URL(request.url, `http://localhost:${PORT}`);

  if (pathname.startsWith('/api/')) {
    forwardToApi(request, response);
  } else if (pathname === '/en') {
    response.writeHead(302, { location: `/en/${search}` }).end();
  } else {
    sendFile(pathname, request, response);
  }
}).listen(PORT, 'localhost', () => {
  console.log(`Traditional Chinese: http://localhost:${PORT}/`);
  console.log(`English:             http://localhost:${PORT}/en/`);
  console.log(`The API is expected at ${API}`);
});

function forwardToApi(request, response) {
  const { method, headers, url } = request;
  const forwarded = sendRequest(new URL(url, API), { method, headers }, (answer) => {
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  forwarded.on('error', () => response.writeHead(502).end('The API is not running.'));
  request.pipe(forwarded);
}

/** A file of the build, or the page that starts the app in the language of the URL. */
function sendFile(pathname, request, response) {
  let file = join(SITE, pathname);
  if (extname(pathname) === '') {
    file = join(SITE, pathname.startsWith('/en/') ? 'en' : '', 'index.html');
  }

  // Never outside the build, whatever the URL says.
  if (!file.startsWith(SITE + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404).end('Not found');
    return;
  }
  const headers = {
    'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    vary: 'accept-encoding',
  };
  // Compressed like on a real server, so that what Lighthouse measures here is realistic.
  if (COMPRESSIBLE.has(extname(file)) && request.headers['accept-encoding']?.includes('gzip')) {
    response.writeHead(200, { ...headers, 'content-encoding': 'gzip' });
    createReadStream(file).pipe(createGzip()).pipe(response);
  } else {
    response.writeHead(200, headers);
    createReadStream(file).pipe(response);
  }
}
