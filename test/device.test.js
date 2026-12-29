import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readMode } from '../site/device.js';

test('mode depends on the address', () => {
  assert.equal(readMode({ hash: '#console', isTop: false }), 'console');
  assert.equal(readMode({ hash: '#incorporato', isTop: false }), 'embedded');
  ['', '#console', '#incorporato', '#altro'].forEach((hash) => assert.equal(readMode({ hash, isTop: true }), 'page'));
  ['', '#altro'].forEach((hash) => assert.equal(readMode({ hash, isTop: false }), 'page'));
});
