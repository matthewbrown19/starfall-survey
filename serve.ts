import { createServer as httpServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const gameDirectory = await realpath(fileURLToPath(new URL('game/', import.meta.url)));
const mediaTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png'
};

export const gameServer = httpServer(async (request, reply) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    reply.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const route = decodeURIComponent((request.url || '/').split('?')[0]);
    const relative = route === '/' ? '/index.html' : route;
    const file = await realpath(resolve(gameDirectory, '.' + relative));
    if (!file.startsWith(gameDirectory + sep)) {
      reply.writeHead(403).end();
      return;
    }
    const content = await readFile(file);
    reply.writeHead(200, {
      'Content-Type': mediaTypes[extname(file)] || 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-cache'
    });
    reply.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    reply.writeHead(404).end('File unavailable');
  }
});

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  gameServer.listen(8080, '127.0.0.1', () => console.log('Starfall Survey is at http://localhost:8080'));
}
