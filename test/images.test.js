import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';

const FOLDER = new URL('../site/images/', import.meta.url);
const MAX_BYTES = 150_000;

test('images stay under 150 KB', () => {
  const names = readdirSync(FOLDER);
  ['city.webp', 'logo.webp'].forEach((name) => assert.ok(names.includes(name), name));
  names.forEach((name) => assert.ok(statSync(new URL(name, FOLDER)).size <= MAX_BYTES, name));
});
