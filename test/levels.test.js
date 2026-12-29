import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXIT_COLUMNS, DEFAULT_SIZE, COUNTED_KINDS, VEHICLES, canMoveTo, cellsOf, createPiece, isHome, isSolved, putPiece } from '../site/rules.js';
import { countMoves, findHint } from '../site/search.js';
import { LEVELS, firstLevelOf } from '../site/levels.js';

const FEWEST_MOVES = [
  2, 3, 2, 4, 3,
  5, 6, 5, 6, 7, 5, 7,
  8, 9, 8, 9, 8, 9, 8, 9, 8,
  10, 11, 10, 11, 10, 10, 11, 10, 11,
];
const FIRST_LEVELS = {
  ambulance: 1, taxi: 1, car: 1, bike: 2, tub: 4, bus: 6, hotdog: 8, cart: 10, sofa: 11, scooter: 13, cow: 14,
  gelato: 16, teacher: 18, dino: 20, fire: 22, penguin: 24, banana: 26,
};
const BANDS = [
  { upTo: 5, min: 3, max: 4 },
  { upTo: 12, min: 5, max: 6 },
  { upTo: 21, min: 6, max: 7 },
  { upTo: 30, min: 7, max: 8 },
];
const APPEARANCES = { bus: 10, bike: 10, cow: 5, fire: 5, gelato: 5, tub: 5, sofa: 5, dino: 5, scooter: 5, cart: 5 };
const GOAL_WORDS = {
  ambulance: /ambulanza/i,
  bike: /bici alla rastrelliera/,
  bus: /autobus alla fermata/,
  cow: /mucca sul prato/,
  fire: /pompieri agli idranti/,
  gelato: /gelati agli ombrelloni/,
  scooter: /monopattino al suo posto/,
  cart: /carrello al suo posto/,
};
const MOCKUP_LEVELS = {
  4: [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 3, 0, [3, 3]), createPiece('tub', 'h', 0, 1), createPiece('taxi', 'h', 2, 1)],
  10: [createPiece('ambulance', 'v', 3, 2), createPiece('bus', 'v', 0, 1, [2, 1]), createPiece('cart', 'v', 2, 2, [2, 0]),
    createPiece('tub', 'v', 2, 4), createPiece('hotdog', 'v', 2, 3), createPiece('taxi', 'h', 3, 0)],
  18: [createPiece('ambulance', 'v', 3, 2), createPiece('bus', 'v', 2, 4, [0, 4]), createPiece('bike', 'v', 2, 3, [3, 1]),
    createPiece('cow', 'v', 1, 3, [2, 3]), createPiece('tub', 'h', 0, 3), createPiece('hotdog', 'v', 2, 1), createPiece('teacher', 'h', 1, 1)],
  28: [createPiece('ambulance', 'v', 3, 2), createPiece('fire', 'v', 1, 0, [0, 0]), createPiece('gelato', 'h', 3, 3, [3, 1]),
    createPiece('scooter', 'v', 2, 1, [0, 4]), createPiece('penguin', 'v', 0, 2), createPiece('sofa', 'h', 4, 0),
    createPiece('dino', 'h', 1, 1), createPiece('banana', 'v', 0, 3)],
};

const kindsOf = ({ pieces }) => pieces.map(({ kind }) => kind);
const countLevelsWith = (kind) => LEVELS.filter((level) => kindsOf(level).includes(kind)).length;
const atGoal = (piece) => ({ ...piece, row: piece.goal[0], col: piece.goal[1] });

function assertInside({ row, col, length, axis }, message) {
  const [lastRow, lastCol] = axis === 'h' ? [row, col + length - 1] : [row + length - 1, col];
  for (const place of [row, col, lastRow, lastCol]) assert.ok(Number.isInteger(place) && place >= 0 && place < DEFAULT_SIZE, message);
}

function assertApart(pieces, taken, message) {
  const cells = [...taken, ...pieces.flatMap((piece) => cellsOf(piece))];
  assert.equal(new Set(cells).size, cells.length, message);
}

function followHints({ pieces: start, best }) {
  const moved = [];
  let pieces = start;
  while (!isSolved(pieces) && moved.length <= best) {
    const { id, row, col } = findHint(pieces);
    assert.ok(canMoveTo(pieces, id, row, col));
    moved.push(id);
    pieces = putPiece(pieces, id, row, col);
  }
  return moved;
}

const solutions = LEVELS.map(followHints);

test('every level is valid', () => {
  for (const { id, pieces } of LEVELS) {
    assert.equal(new Set(pieces.map(({ kind }) => kind)).size, pieces.length, id);
    for (const piece of pieces) {
      const { kind, axis, length, goal } = piece;
      const name = `${id} ${kind}`;
      assert.equal(piece.id, kind, name);
      assert.equal(length, VEHICLES[kind].length, name);
      assert.ok(['h', 'v'].includes(axis), name);
      assert.equal(Boolean(goal), VEHICLES[kind].hasGoal, name);
      assertInside(piece, name);
      if (goal) assertInside(atGoal(piece), name);
      if (goal && length > 1) assert.equal(axis === 'h' ? goal[0] : goal[1], axis === 'h' ? piece.row : piece.col, name);
    }
    assertApart(pieces, [], id);
    assertApart(pieces.filter(({ goal }) => goal).map(atGoal), [EXIT_COLUMNS.ambulance, DEFAULT_SIZE + EXIT_COLUMNS.ambulance], id);
    const ambulance = pieces.find(({ kind }) => kind === 'ambulance');
    assert.deepEqual([ambulance.axis, ambulance.col], ['v', EXIT_COLUMNS.ambulance], id);
    assert.equal(pieces.find(({ kind }) => kind === 'sofa')?.axis ?? 'h', 'h', id);
  }
});

test('every level has its exact minimum', () => {
  assert.deepEqual(LEVELS.map(({ best }) => best), FEWEST_MOVES);
  assert.deepEqual(LEVELS.map(({ pieces }) => countMoves(pieces)), FEWEST_MOVES);
  assert.deepEqual(solutions.map((moved) => moved.length), FEWEST_MOVES);
});

test('every level meets the acceptance rules', () => {
  LEVELS.forEach(({ id, pieces }, index) => {
    assert.equal(isSolved(pieces), false, id);
    assert.deepEqual(pieces.filter(isHome), [], id);
    assert.ok(new Set(solutions[index]).size >= pieces.length - 1, id);
  });
});

test('vehicle count follows the bands', () => {
  assert.equal(LEVELS.length, 30);
  LEVELS.forEach(({ id, pieces }, index) => {
    const { min, max } = BANDS.find(({ upTo }) => index < upTo);
    assert.ok(pieces.length >= min && pieces.length <= max, id);
  });
});

test('vehicles arrive on time', () => {
  assert.deepEqual(firstLevelOf, FIRST_LEVELS);
  for (const [kind, number] of Object.entries(FIRST_LEVELS)) {
    assert.equal(LEVELS.findIndex((level) => kindsOf(level).includes(kind)) + 1, number, kind);
  }
});

test('one full run wins the first two pages', () => {
  assert.equal(countLevelsWith('ambulance'), 30);
  for (const kind of COUNTED_KINDS) {
    assert.ok(countLevelsWith(kind) >= (APPEARANCES[kind] ?? 1), kind);
  }
});

test('mockup levels keep their positions, with the cart for the bike in the tenth', () => {
  for (const [number, pieces] of Object.entries(MOCKUP_LEVELS)) assert.deepEqual(LEVELS[number - 1].pieces, pieces, number);
});

test('ids and sentences', () => {
  assert.equal(new Set(LEVELS.map(({ id }) => id)).size, 30);
  for (const level of LEVELS) {
    assert.match(level.id, /^p0(0[1-9]|[12]\d|30)$/);
    for (const [kind, words] of Object.entries(GOAL_WORDS)) {
      assert.equal(words.test(level.goal), kindsOf(level).includes(kind), `${level.id} ${kind}`);
    }
  }
});
