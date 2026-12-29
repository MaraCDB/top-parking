import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_KEY, needsReload, offersFullScreen, readFrame, readMode, writeFrame } from '../site/device.js';

test('mode depends on the address', () => {
  assert.equal(readMode({ hash: '#console', isTop: false }), 'console');
  assert.equal(readMode({ hash: '#incorporato', isTop: false }), 'embedded');
  ['', '#console', '#incorporato', '#altro'].forEach((hash) => assert.equal(readMode({ hash, isTop: true }), 'page'));
  ['', '#altro'].forEach((hash) => assert.equal(readMode({ hash, isTop: false }), 'page'));
});

test('full screen button hides when useless', () => {
  const useful = { enabled: true, mode: 'page', installed: false, full: null };
  assert.equal(offersFullScreen(useful), true);
  [{ enabled: false }, { enabled: undefined }, { mode: 'console' }, { mode: 'embedded' }, { installed: true }, { full: {} }].forEach((change) => {
    assert.equal(offersFullScreen({ ...useful, ...change }), false);
  });
});

test('the page reloads for the frame, but never in full screen or with a level under way', () => {
  const calm = { full: null, isLevelUnderway: false };
  [true, false].forEach((canFrame) => {
    const crossed = { ...calm, isFramed: !canFrame, canFrame };
    assert.equal(needsReload(crossed), true);
    assert.equal(needsReload({ ...crossed, full: {} }), false);
    assert.equal(needsReload({ ...crossed, isLevelUnderway: true }), false);
    assert.equal(needsReload({ ...calm, isFramed: canFrame, canFrame }), false);
  });
});

test('the chosen frame is remembered, and a blocked storage is ignored', () => {
  const saved = new Map();
  const storage = { getItem: (name) => saved.get(name) ?? null, setItem: (name, value) => saved.set(name, value) };
  assert.equal(readFrame(storage), 'console');
  writeFrame(storage, 'phone');
  assert.equal(saved.get(FRAME_KEY), 'phone');
  assert.equal(readFrame(storage), 'phone');
  writeFrame(storage, 'console');
  assert.equal(readFrame(storage), 'console');
  assert.equal(readFrame(null), 'console');
  assert.doesNotThrow(() => writeFrame(null, 'phone'));
});
