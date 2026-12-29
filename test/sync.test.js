import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../integrazione/sync-top-parking.mjs', import.meta.url));
const OLD_GAME = 'public/top-parking/old.js';
const SOURCE_FILES = {
  'site/index.html': '<p>game</p>',
  'site/sw.js': 'offline',
  'site/art/sw.js': 'drawing',
  'site/art/not-sw.js': 'other drawing',
  'integrazione/top-parking-bridge.ts': 'export const BRIDGE = 1;\n',
  'README.md': 'first',
};

const folder = mkdtempSync(join(tmpdir(), 'top-parking-sync-'));
after(() => rmSync(folder, { recursive: true, force: true }));

function writeFiles(root, files) {
  Object.entries(files).forEach(([name, text]) => {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  });
}

const git = (root, ...args) => execFileSync('git', ['-C', root, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

const readFiles = (root) => Object.fromEntries(readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => [path.slice(root.length + 1).replaceAll('\\', '/'), readFileSync(path, 'utf8')]));

function setUp({ packageName = 'top-pop' } = {}) {
  const root = mkdtempSync(join(folder, 'case-'));
  const [source, city] = ['top-parking', 'city'].map((name) => join(root, name));
  writeFiles(source, SOURCE_FILES);
  cpSync(SCRIPT, join(source, 'integrazione', 'sync-top-parking.mjs'));
  git(source, 'init', '--quiet');
  git(source, 'add', '.');
  git(source, 'commit', '--quiet', '-m', 'game');
  writeFiles(city, {
    'package.json': JSON.stringify({ name: packageName }),
    'publish.json': '{}',
    'docs/notes.md': 'notes',
    'src/main.ts': 'city',
    [OLD_GAME]: 'old',
  });
  const run = () => spawnSync(process.execPath, [join(source, 'integrazione', 'sync-top-parking.mjs')], { cwd: city, encoding: 'utf8' });
  return { source, city, run };
}

function assertRefused({ city, run }, reason) {
  const before = readFiles(city);
  const { status, stderr } = run();
  assert.notEqual(status, 0);
  assert.match(stderr, reason);
  assert.deepEqual(readFiles(city), before);
}

test('sync refuses the wrong folder', () => {
  assertRefused(setUp({ packageName: 'top-pet' }), /Not the top-pop repository/);
  const withoutPackage = setUp();
  rmSync(join(withoutPackage.city, 'package.json'));
  assertRefused(withoutPackage, /Not the top-pop repository/);
});

test('sync refuses uncommitted changes', () => {
  const changes = [
    ({ source }) => writeFiles(source, { 'site/index.html': 'changed' }),
    ({ source }) => writeFiles(source, { 'site/new.js': 'new' }),
    ({ source }) => writeFiles(source, { 'integrazione/top-parking-bridge.ts': 'changed' }),
    ({ source }) => rmSync(join(source, 'integrazione/top-parking-bridge.ts')),
  ];
  changes.forEach((change) => {
    const folders = setUp();
    change(folders);
    assertRefused(folders, /uncommitted changes/);
  });
});

test('sync copies game, bridge and version', () => {
  const { source, city, run } = setUp();
  writeFiles(source, { 'README.md': 'changes outside the copied folders are allowed' });
  const { status, stderr } = run();
  assert.equal(status, 0, stderr);

  const commit = git(source, 'rev-parse', 'HEAD');
  const { 'public/top-parking/VERSION.json': versionText, ...files } = readFiles(city);
  const { copied, ...version } = JSON.parse(versionText);
  assert.deepEqual(version, { source: 'top-parking', commit });
  assert.match(copied, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(files, {
    'package.json': '{"name":"top-pop"}',
    'publish.json': '{}',
    'docs/notes.md': 'notes',
    'src/main.ts': 'city',
    'public/top-parking/index.html': '<p>game</p>',
    'public/top-parking/art/sw.js': 'drawing',
    'public/top-parking/art/not-sw.js': 'other drawing',
    'src/top-parking/top-parking-bridge.ts': `// Copied from top-parking ${commit.slice(0, 7)}: do not edit here.\nexport const BRIDGE = 1;\n`,
  });
});
