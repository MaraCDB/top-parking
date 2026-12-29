import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RESULT_DELAY, createResultCard } from '../site/screens/result-card.js';

function setUp(t, isReduced = false) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  const card = createResultCard({
    show: () => calls.push('show'),
    hide: () => calls.push('hide'),
    isMotionReduced: () => isReduced,
  });
  return { card, calls, wait: (time) => t.mock.timers.tick(time) };
}

test('the card waits for the ambulance to drive out', (t) => {
  const { card, calls, wait } = setUp(t);
  card.openAfterMove();
  wait(RESULT_DELAY - 1);
  assert.deepEqual(calls, []);
  wait(1);
  assert.deepEqual(calls, ['show']);
});

test('with reduced motion the card is shown at once, and only once', (t) => {
  const { card, calls, wait } = setUp(t, true);
  card.openAfterMove();
  assert.deepEqual(calls, ['show']);
  wait(RESULT_DELAY * 2);
  assert.deepEqual(calls, ['show']);
});

test('leaving or restarting before the delay ends leaves no late card', (t) => {
  const { card, calls, wait } = setUp(t);
  card.openAfterMove();
  wait(RESULT_DELAY / 2);
  card.close();
  wait(RESULT_DELAY * 2);
  assert.deepEqual(calls, []);
});

test('a finished level left early shows its card when it is opened again', (t) => {
  const { card, calls, wait } = setUp(t);
  card.openAfterMove();
  card.close();
  card.open();
  wait(RESULT_DELAY * 2);
  assert.deepEqual(calls, ['show']);
});

test('the card closes once and can come back for the next level', (t) => {
  const { card, calls, wait } = setUp(t);
  card.open();
  card.close();
  card.close();
  card.openAfterMove();
  wait(RESULT_DELAY);
  assert.deepEqual(calls, ['show', 'hide', 'show']);
});

test('a pause stops the wait and only a card about to appear waits again', (t) => {
  const { card, calls, wait } = setUp(t);
  card.openAfterMove();
  wait(RESULT_DELAY / 2);
  card.pause();
  wait(RESULT_DELAY * 2);
  assert.deepEqual(calls, []);
  card.resume();
  wait(RESULT_DELAY);
  assert.deepEqual(calls, ['show']);
  card.close();
  card.pause();
  card.resume();
  wait(RESULT_DELAY * 2);
  assert.deepEqual(calls, ['show', 'hide']);
});
