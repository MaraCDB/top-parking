import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const PORT = Number(process.env.PORT) || 5220;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };
const FILES = new Set(['index.html', 'style.css', 'rules.js', 'mix-rules.js', 'hint.js', 'awards.js', 'stickers.js', 'album.js', 'fences.js', 'boards.js', 'art.js', 'game.js', 'home.js', 'home.css', 'device.js', 'logo.png', 'city.png', 'font/bagel-fat-one.woff2', 'font/lexend.woff2']);

createServer(async (request, response) => {
  const name = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!FILES.has(name)) { response.writeHead(404).end(); return; }
  const body = await readFile(new URL(name, import.meta.url));
  response.writeHead(200, { 'Content-Type': TYPES[extname(name)], 'Cache-Control': 'no-store' }).end(body);
}).listen(PORT, '0.0.0.0', () => console.log(`http://localhost:${PORT}/`));
