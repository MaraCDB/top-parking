/**
 * Copies Top Parking into Top Pop Ville. Run it from the root of the top-pop repository:
 *   node ../top-parking/integrazione/sync-top-parking.mjs
 * It never runs by itself: updating the copy is always a choice.
 */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = resolve(fileURLToPath(new URL('..', import.meta.url)));
const target = process.cwd();
const git = (...args) => execFileSync('git', ['-C', source, ...args], { encoding: 'utf8' }).trim();
const readPackageName = async () => {
  try {
    return JSON.parse(await readFile(join(target, 'package.json'), 'utf8')).name;
  } catch {
    return null;
  }
};

if ((await readPackageName()) !== 'top-pop') throw new Error(`Not the top-pop repository: ${target}`);
if (git('status', '--porcelain', '--', 'site', 'integrazione')) {
  throw new Error('top-parking has uncommitted changes: commit them first, so the copy has a precise version.');
}

const commit = git('rev-parse', 'HEAD');
const shortCommit = commit.slice(0, 7);
const bridge = await readFile(join(source, 'integrazione', 'top-parking-bridge.ts'), 'utf8');
const site = join(source, 'site');
const serviceWorker = join(site, 'sw.js');
const gameFolder = join(target, 'public', 'top-parking');
const bridgeFolder = join(target, 'src', 'top-parking');
const version = { source: 'top-parking', commit, copied: new Date().toISOString().slice(0, 10) };

await rm(gameFolder, { recursive: true, force: true });
await cp(site, gameFolder, { recursive: true, filter: (path) => path !== serviceWorker });
await writeFile(join(gameFolder, 'VERSION.json'), `${JSON.stringify(version, null, 2)}\n`);
await mkdir(bridgeFolder, { recursive: true });
await writeFile(join(bridgeFolder, 'top-parking-bridge.ts'), `// Copied from top-parking ${shortCommit}: do not edit here.\n${bridge}`);
console.log(`top-parking ${shortCommit} copied to public/top-parking and src/top-parking/top-parking-bridge.ts`);
