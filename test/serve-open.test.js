import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { LEVELS } from '../site/levels.js';
import { SAVE_KEY, isLevelOpen, repairState } from '../site/save.js';
import { openState, withOpenLevels } from '../tools/serve-open.mjs';

function savedAfterLoading(saved) {
  const values = new Map(saved === undefined ? [] : [[SAVE_KEY, saved]]);
  const localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const [, script] = withOpenLevels('<html><head></head></html>').match(/<script>(.*)<\/script>/);
  runInNewContext(script, { localStorage });
  return values.get(SAVE_KEY);
}

test('the trial server opens every level of an empty game', () => {
  const state = repairState(JSON.parse(savedAfterLoading()));
  assert.ok(LEVELS.every((_, index) => isLevelOpen(state, index)));
  assert.deepEqual(state.levels, openState().levels);
});

test('the trial server leaves a saved game alone', () => {
  assert.equal(savedAfterLoading('{"moves":3}'), '{"moves":3}');
});
