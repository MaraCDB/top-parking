import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXIT, createPiece } from '../site/rules.js';
import { createAttempt } from '../site/attempt.js';

const LEVEL = {
  id: 'test',
  pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 4, 0, [4, 4]), createPiece('taxi', 'h', 1, 1)],
};

test('consecutive slides of one vehicle are one move', () => {
  const attempt = createAttempt(LEVEL);
  attempt.move('taxi', 1, 2);
  attempt.move('taxi', 1, 3);
  attempt.move('bike', 3, 0);
  attempt.move('taxi', 1, 0);
  assert.equal(attempt.moves, 3);
});

test('a move that is not allowed changes nothing', () => {
  const attempt = createAttempt(LEVEL);
  assert.equal(attempt.move('taxi', 2, 1), null);
  assert.equal(attempt.move('taxi', 1, 1), null);
  assert.equal(attempt.hasMoves, false);
  assert.equal(attempt.undo(), false);
  assert.equal(attempt.restart(), false);
});

test('undone moves are not counted', () => {
  const attempt = createAttempt(LEVEL);
  attempt.move('taxi', 1, 2);
  attempt.move('taxi', 1, 3);
  assert.equal(attempt.undo(), true);
  assert.equal(attempt.moves, 1);
  assert.equal(attempt.pieces[2].col, 2);
  attempt.move('bike', 3, 0);
  attempt.undo();
  attempt.move('taxi', 1, 0);
  assert.equal(attempt.moves, 1);
  attempt.undo();
  attempt.undo();
  assert.equal(attempt.moves, 0);
  assert.equal(attempt.hasMoves, false);
});

test('restart clears moves and the used hint', () => {
  const attempt = createAttempt(LEVEL);
  attempt.markHint();
  attempt.move('taxi', 1, 2);
  assert.equal(attempt.usedHint, true);
  assert.equal(attempt.restart(), true);
  assert.equal(attempt.moves, 0);
  assert.equal(attempt.usedHint, false);
  assert.deepEqual(attempt.pieces, LEVEL.pieces);
});

test('hint is counted once per position', () => {
  const attempt = createAttempt(LEVEL);
  assert.equal(attempt.markHint(), true);
  assert.equal(attempt.markHint(), false);
  attempt.move('taxi', 1, 2);
  assert.equal(attempt.markHint(), true);
});

test('a move reports what happened', () => {
  const attempt = createAttempt(LEVEL);
  assert.deepEqual(attempt.move('taxi', 1, 3), { hasLeft: false, isPlaced: false, opened: ['ambulance'], isSolved: false });
  assert.deepEqual(attempt.move('ambulance', 0, 2), { hasLeft: true, isPlaced: false, opened: [], isSolved: false });
  assert.deepEqual(attempt.move('bike', 4, 4), { hasLeft: false, isPlaced: true, opened: [], isSolved: true });
});

test('a finished level accepts nothing more', () => {
  const attempt = createAttempt(LEVEL);
  attempt.move('taxi', 1, 3);
  attempt.move('ambulance', 0, 2);
  attempt.move('bike', 4, 4);
  assert.equal(attempt.isSolved, true);
  assert.equal(attempt.move('bike', 4, 3), null);
  assert.equal(attempt.undo(), false);
  assert.equal(attempt.markHint(), false);
  assert.equal(attempt.moves, 3);
});

test('each barrier opens on its own', () => {
  const attempt = createAttempt({
    size: 6,
    pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('fire', 'v', 3, 4, EXIT), createPiece('taxi', 'h', 1, 1), createPiece('car', 'h', 2, 4)],
  });
  assert.equal(attempt.size, 6);
  assert.deepEqual(attempt.move('taxi', 1, 2).opened, []);
  assert.deepEqual(attempt.move('taxi', 1, 4).opened, ['ambulance']);
  assert.deepEqual(attempt.move('taxi', 1, 0).opened, []);
  assert.deepEqual(attempt.move('car', 2, 0).opened, ['fire']);
  assert.equal(attempt.move('car', 2, 5), null);
  const left = attempt.move('fire', 0, 4);
  assert.deepEqual([left.hasLeft, left.isPlaced, left.isSolved], [true, false, false]);
});
