import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIAL_LEVELS } from '../fixtures/trial-levels.js';
import { EXIT, createPiece, canMoveTo, putPiece, isSolved } from '../site/rules.js';
import { countMoves, findHint } from '../site/search.js';

const MOCKUP_LEVELS = [
  [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 3, 0, [3, 3]), createPiece('tub', 'h', 0, 1), createPiece('taxi', 'h', 2, 1)],
  [createPiece('ambulance', 'v', 3, 2), createPiece('bus', 'v', 0, 1, [2, 1]), createPiece('bike', 'v', 2, 2, [2, 0]),
    createPiece('tub', 'v', 2, 4), createPiece('hotdog', 'v', 2, 3), createPiece('taxi', 'h', 3, 0)],
  [createPiece('ambulance', 'v', 3, 2), createPiece('bus', 'v', 2, 4, [0, 4]), createPiece('bike', 'v', 2, 3, [3, 1]),
    createPiece('cow', 'v', 1, 3, [2, 3]), createPiece('tub', 'h', 0, 3), createPiece('hotdog', 'v', 2, 1), createPiece('teacher', 'h', 1, 1)],
  [createPiece('ambulance', 'v', 3, 2), createPiece('fire', 'v', 1, 0, [0, 0]), createPiece('gelato', 'h', 3, 3, [3, 1]),
    createPiece('scooter', 'v', 2, 1, [0, 4]), createPiece('penguin', 'v', 0, 2), createPiece('sofa', 'h', 4, 0),
    createPiece('dino', 'h', 1, 1), createPiece('banana', 'v', 0, 3)],
];

function followHints(start, size) {
  let pieces = start;
  let moves = 0;
  while (!isSolved(pieces)) {
    const { id, row, col, isOut } = findHint(pieces, size);
    assert.ok(canMoveTo(pieces, id, row, col, size), `hint ${id} to ${row},${col} is not a legal move`);
    pieces = putPiece(pieces, id, row, col);
    assert.equal(Boolean(pieces.find((piece) => piece.id === id).isOut), isOut);
    moves += 1;
    assert.ok(moves <= 30, 'hints go round in circles');
  }
  return moves;
}

test('mockup levels need 4, 7, 9 and 11 moves', () => {
  assert.deepEqual(MOCKUP_LEVELS.map((pieces) => countMoves(pieces)), [4, 7, 9, 11]);
  assert.deepEqual(MOCKUP_LEVELS.map((pieces) => followHints(pieces)), [4, 7, 9, 11]);
});

test('solved board has no hint', () => {
  const pieces = [{ ...createPiece('ambulance', 'v', 0, 2), isOut: true }, createPiece('bike', 'v', 3, 3, [3, 3])];
  assert.equal(findHint(pieces), null);
  assert.equal(countMoves(pieces), 0);
});

test('blocked board has no solution', () => {
  const pieces = [createPiece('ambulance', 'v', 3, 2), createPiece('banana', 'h', 1, 0), createPiece('taxi', 'h', 1, 3)];
  assert.equal(countMoves(pieces), null);
  assert.equal(findHint(pieces), null);
});

test('search gives up past the position limit', () => {
  assert.equal(countMoves(MOCKUP_LEVELS[3], 5, 100), null);
});

test('hints finish the boards with two exits in the fewest moves', () => {
  assert.deepEqual(TRIAL_LEVELS.map(({ pieces, size }) => countMoves(pieces, size)), [14, 19, 20, 28]);
  assert.deepEqual(TRIAL_LEVELS.map(({ pieces, size }) => followHints(pieces, size)), [14, 19, 20, 28]);
});

test('the wrong exit is no way out', () => {
  assert.equal(countMoves([createPiece('ambulance', 'v', 3, 4)], 6), null);
  assert.equal(countMoves([createPiece('ambulance', 'v', 3, 2), createPiece('fire', 'v', 3, 2, EXIT)], 6), null);
  assert.equal(countMoves([createPiece('ambulance', 'v', 3, 2), createPiece('fire', 'v', 3, 4, EXIT)], 6), 2);
});
