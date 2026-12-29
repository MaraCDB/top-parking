import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LEVELS } from '../site/levels.js';
import { SAVE_KEY, createState } from '../site/save.js';

const PORT = 5224;
const SITE = fileURLToPath(new URL('../site/', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json',
};

/** A saved game in which every level is finished, so every level can be chosen. */
export const openState = () => ({
  ...createState(),
  levels: Object.fromEntries(LEVELS.map(({ id }) => [id, { alone: false, exact: false }])),
});

/** The page with a script that saves the open game before the game reads it, unless a game is already saved. */
export function withOpenLevels(page) {
  const seed = `localStorage.getItem('${SAVE_KEY}') ?? localStorage.setItem('${SAVE_KEY}', ${JSON.stringify(JSON.stringify(openState()))});`;
  return page.replace('<head>', () => `<head>\n<script>${seed}</script>`);
}

async function answer(request, response) {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = normalize(join(SITE, decodeURIComponent(pathname.endsWith('/') ? `${pathname}index.html` : pathname)));
    if (!file.startsWith(SITE.endsWith(sep) ? SITE : SITE + sep)) throw new Error('outside the site');
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(extname(file) === '.html' ? withOpenLevels(content.toString()) : content);
  } catch {
    response.writeHead(404).end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer(answer).listen(PORT, () => console.log(`Every level open: http://localhost:${PORT}`));
}
