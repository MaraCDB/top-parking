import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COUNTED_KINDS, DEFAULT_SIZE, EXIT_COLUMNS, VEHICLES, canMoveTo, cellsOf, isHome, isSolved, putPiece } from '../site/rules.js';
import { countMoves, findHint } from '../site/search.js';
import { LEVELS, firstLevelOf } from '../site/levels.js';
import { measureLevel } from '../tools/level-measure.mjs';

const FEWEST_MOVES = [2, 3, 4, 5, 5, 6, 6, 6, 7, 7, 8, 9, 9, 9, 10, 14, 16, 18, 19, 19, 19, 20, 20, 20, 20, 23, 23, 24, 28, 28];
const FIRST_LEVELS = {
  ambulance: 1,
  taxi: 1,
  car: 1,
  tub: 2,
  bike: 3,
  hotdog: 4,
  bus: 5,
  cow: 6,
  sofa: 6,
  cart: 7,
  scooter: 9,
  teacher: 9,
  fire: 11,
  dino: 11,
  gelato: 12,
  banana: 14,
  penguin: 15,
  carGreen: 16,
};
const TRIAL_LEVELS = { p038: 16, p042: 20, p047: 25, p052: 30 };
const GROUPS = [
  { upTo: 15, size: 5, exits: 1, vehicles: [3, 8], mostFree: 19 },
  { upTo: 24, size: 6, exits: 1, vehicles: [12, 13], mostFree: 9 },
  { upTo: 30, size: 6, exits: 2, vehicles: [12, 13], mostFree: 9 },
];
const LEAST_MOVES_BEFORE_LEAVING = 5;
const APPEARANCES = { ambulance: 30, bus: 10, bike: 10, cow: 5, fire: 5, gelato: 5, tub: 5, sofa: 5, dino: 5, scooter: 5, cart: 5 };
const GOAL_WORDS = {
  bike: /bici alla rastrelliera/,
  bus: /autobus alla fermata/,
  cow: /mucca sul prato/,
  gelato: /gelati agli ombrelloni/,
  scooter: /monopattino al suo posto/,
  cart: /carrello al suo posto/,
};

const groupOf = (index) => GROUPS.find(({ upTo }) => index < upTo);
const sizeOf = ({ size = DEFAULT_SIZE }) => size;
const kindsOf = ({ pieces }) => pieces.map(({ kind }) => kind);
const countLevelsWith = (kind) => LEVELS.filter((level) => kindsOf(level).some((other) => (VEHICLES[other].countsAs ?? other) === kind)).length;
const atGoal = (piece) => ({ ...piece, row: piece.goal[0], col: piece.goal[1] });
const leavers = ({ pieces }) => pieces.filter((piece) => piece.leaves);
const isRising = (numbers) => numbers.every((number, index) => index === 0 || number > numbers[index - 1]);

function assertInside({ row, col, length, axis }, size, message) {
  const [lastRow, lastCol] = axis === 'h' ? [row, col + length - 1] : [row + length - 1, col];
  for (const place of [row, col, lastRow, lastCol]) assert.ok(Number.isInteger(place) && place >= 0 && place < size, message);
}

function assertApart(pieces, taken, size, message) {
  const cells = [...taken, ...pieces.flatMap((piece) => cellsOf(piece, size))];
  assert.equal(new Set(cells).size, cells.length, message);
}

function followHints(level) {
  const size = sizeOf(level);
  const moved = [];
  let { pieces } = level;
  while (!isSolved(pieces) && moved.length <= level.best) {
    const { id, row, col } = findHint(pieces, size);
    assert.ok(canMoveTo(pieces, id, row, col, size), `${level.id} ${id}`);
    moved.push(id);
    pieces = putPiece(pieces, id, row, col);
  }
  return moved;
}

const solutions = LEVELS.map(followHints);
const measures = LEVELS.map((level) => measureLevel(level, LEAST_MOVES_BEFORE_LEAVING));

test('every level is valid', () => {
  for (const level of LEVELS) {
    const { id, pieces } = level;
    const size = sizeOf(level);
    assert.equal(new Set(kindsOf(level)).size, pieces.length, id);
    for (const piece of pieces) {
      const { kind, axis, length, goal } = piece;
      const name = `${id} ${kind}`;
      assert.equal(piece.id, kind, name);
      assert.equal(length, VEHICLES[kind].length, name);
      assert.ok(['h', 'v'].includes(axis), name);
      if (!piece.leaves) assert.equal(Boolean(goal), VEHICLES[kind].hasGoal, name);
      assertInside(piece, size, name);
      if (!goal) continue;
      assertInside(atGoal(piece), size, name);
      if (length > 1) assert.equal(axis === 'h' ? goal[0] : goal[1], axis === 'h' ? piece.row : piece.col, name);
    }
    const exitCells = leavers(level).flatMap(({ kind }) => [EXIT_COLUMNS[kind], size + EXIT_COLUMNS[kind]]);
    assertApart(pieces, [], size, id);
    assertApart(pieces.filter(({ goal }) => goal).map(atGoal), exitCells, size, id);
    for (const { kind, axis, col } of leavers(level)) assert.deepEqual([axis, col], ['v', EXIT_COLUMNS[kind]], id);
    assert.equal(pieces.find(({ kind }) => kind === 'sofa')?.axis ?? 'h', 'h', id);
  }
});

test('every level has its exact minimum and the hints reach it', () => {
  assert.deepEqual(LEVELS.map(({ best }) => best), FEWEST_MOVES);
  assert.deepEqual(LEVELS.map((level) => countMoves(level.pieces, sizeOf(level))), FEWEST_MOVES);
  assert.deepEqual(solutions.map((moved) => moved.length), FEWEST_MOVES);
});

test('every level is harder than the one before', () => {
  assert.ok(isRising(measures.map(({ bits }) => bits)), measures.map(({ bits }) => bits).join(' '));
  assert.deepEqual(measures.map(({ moves }) => moves), FEWEST_MOVES);
  assert.deepEqual([...FEWEST_MOVES].sort((one, other) => one - other), FEWEST_MOVES);
});

test('no vehicle starts at its place and all of them are needed', () => {
  LEVELS.forEach(({ id, pieces }, index) => {
    assert.equal(isSolved(pieces), false, id);
    assert.deepEqual(pieces.filter(isHome), [], id);
    assert.ok(measures[index].moved >= pieces.length - Number(index < 15), id);
  });
});

test('size, exits and crowding follow the table', () => {
  assert.equal(LEVELS.length, 30);
  LEVELS.forEach((level, index) => {
    const { size, exits, vehicles: [least, most], mostFree } = groupOf(index);
    const { vehicles, free } = measures[index];
    assert.deepEqual([sizeOf(level), leavers(level).length], [size, exits], level.id);
    assert.ok(vehicles >= least && vehicles <= most && free <= mostFree, level.id);
  });
});

test('on the big boards nobody leaves in the first moves', () => {
  LEVELS.forEach(({ id }, index) => {
    if (index < 15) return;
    assert.ok(measures[index].firstLeaving >= LEAST_MOVES_BEFORE_LEAVING, id);
    assert.ok(measures[index].soonest >= (id === 'p038' ? 3 : LEAST_MOVES_BEFORE_LEAVING), id);
  });
});

test('neighbours do not look alike', () => {
  const cellsWith = ({ pieces }) => pieces.map(({ kind, axis, row, col }) => [kind, axis, row, col].join());
  LEVELS.slice(1).forEach((level, index) => {
    const before = cellsWith(LEVELS[index]);
    const same = cellsWith(level).filter((cell) => before.includes(cell));
    assert.ok(same.length <= level.pieces.length / 3, `${LEVELS[index].id} ${level.id}: ${same.join(' ')}`);
  });
});

test('vehicles arrive on time', () => {
  assert.deepEqual(firstLevelOf, FIRST_LEVELS);
  for (const [kind, number] of Object.entries(FIRST_LEVELS)) {
    assert.equal(LEVELS.findIndex((level) => kindsOf(level).includes(kind)) + 1, number, kind);
  }
});

test('one full run wins the first two pages', () => {
  for (const kind of COUNTED_KINDS) assert.ok(countLevelsWith(kind) >= (APPEARANCES[kind] ?? 1), kind);
});

test('the levels of the trial and the last small one keep their places', () => {
  for (const [id, number] of Object.entries(TRIAL_LEVELS)) assert.equal(LEVELS[number - 1].id, id);
  assert.equal(LEVELS[14].id, 'p024');
});

test('ids and sentences', () => {
  assert.equal(new Set(LEVELS.map(({ id }) => id)).size, 30);
  for (const level of LEVELS) {
    assert.match(level.id, /^p0(0[1-9]|[1-4]\d|5[0-2])$/);
    for (const [kind, words] of Object.entries(GOAL_WORDS)) {
      assert.equal(words.test(level.goal), kindsOf(level).includes(kind), `${level.id} ${kind}`);
    }
    const fire = level.pieces.find(({ kind }) => kind === 'fire');
    assert.match(level.goal, fire?.leaves ? /mbulanza fuori dal blu/ : /mbulanza(?! fuori dal)/, level.id);
    assert.equal(/pompieri agli idranti/.test(level.goal), Boolean(fire && !fire.leaves), level.id);
    assert.equal(/pompieri fuori dal rosso/.test(level.goal), Boolean(fire?.leaves), level.id);
  }
});
