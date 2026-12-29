import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const SITE = new URL('site/', ROOT);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));

test('the manifest has relative paths and icons of the declared sizes', () => {
  const manifest = readJson('site/manifest.webmanifest');
  assert.deepEqual([manifest.name, manifest.short_name, manifest.lang, manifest.theme_color], ['Top Parking', 'Top Parking', 'it', '#FF6B6B']);
  assert.deepEqual([manifest.id, manifest.start_url, manifest.scope], ['/top-parking/', './', './']);
  assert.deepEqual(manifest.icons.map(({ sizes, purpose }) => [sizes, purpose]), [['192x192', undefined], ['512x512', undefined], ['512x512', 'maskable']]);
  manifest.icons.forEach(({ src, sizes }) => {
    const png = readFileSync(new URL(src, SITE));
    assert.equal(png.toString('latin1', 1, 4), 'PNG', src);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  });
});

test('the page links the manifest and the icons, with relative paths', () => {
  const page = readFileSync(new URL('index.html', SITE), 'utf8');
  const links = [...page.matchAll(/<link rel="([^"]+)" href="([^"]+)"/g)].map(([, rel, href]) => ({ rel, href }));
  ['manifest', 'icon', 'apple-touch-icon'].forEach((name) => assert.ok(links.some(({ rel }) => rel === name), name));
  links.forEach(({ href }) => assert.ok(!href.startsWith('/') && existsSync(new URL(href, SITE)), href));
  assert.ok(page.includes(`<meta name="theme-color" content="${readJson('site/manifest.webmanifest').theme_color}">`));
});

test('the Lab card is complete and its logo exists', () => {
  const { output, card } = readJson('publish.json');
  assert.equal(output, 'site');
  assert.deepEqual(card, { name: 'Top Parking', logo: 'assets/logo-card.webp', color: '#FF6B6B', inDevelopment: false });
  assert.ok(existsSync(new URL(card.logo, ROOT)));
});
