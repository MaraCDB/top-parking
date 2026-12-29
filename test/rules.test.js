import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SIZE, VEHICLES, createPiece, cellsOf, isSmall, reachableCells, rangeOf, canMoveTo, putPiece, isExitOpen, isHome, isSolved,
} from '../site/rules.js';

const cell = (row, col) => row * SIZE + col;

test('long vehicles slide only along their axis', () => {
  const pieces = [createPiece('taxi', 'h', 2, 1), createPiece('banana', 'v', 1, 4)];
  assert.deepEqual(rangeOf(pieces, pieces[0]), { min: 0, max: 2 });
  assert.equal(canMoveTo(pieces, 'taxi', 2, 2), true);
  assert.equal(canMoveTo(pieces, 'taxi', 2, 0), true);
  assert.equal(canMoveTo(pieces, 'taxi', 3, 1), false);
  assert.equal(canMoveTo(pieces, 'taxi', 2, 3), false);
  assert.equal(canMoveTo(pieces, 'taxi', 2, 1), false);
  assert.equal(canMoveTo(pieces, 'bus', 0, 0), false);
});

test('small vehicles turn corners but never cross', () => {
  const pieces = [createPiece('bike', 'v', 0, 0), createPiece('taxi', 'h', 1, 0), createPiece('tub', 'v', 3, 3), createPiece('sofa', 'h', 3, 0)];
  assert.equal(isSmall(pieces[0]), true);
  assert.equal(isSmall(pieces[1]), false);
  assert.ok(reachableCells(pieces, pieces[0]).includes(cell(2, 0)));
  assert.equal(canMoveTo(pieces, 'bike', 2, 0), true);
  const walled = [createPiece('bike', 'v', 4, 0), createPiece('taxi', 'h', 3, 0), createPiece('tub', 'v', 3, 2)];
  assert.deepEqual(reachableCells(walled, walled[0]).sort((a, b) => a - b), [cell(4, 0), cell(4, 1)]);
  assert.equal(canMoveTo(walled, 'bike', 0, 0), false);
  assert.equal(canMoveTo(walled, 'bike', 4, 5), false);
});

test('ambulance leaves and frees the board', () => {
  const pieces = [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 4, 4)];
  assert.equal(isExitOpen(pieces), true);
  assert.equal(isExitOpen([...pieces, createPiece('taxi', 'h', 1, 1)]), false);
  const after = putPiece(pieces, 'ambulance', 0, 2);
  assert.equal(after[0].isOut, true);
  assert.equal(isHome(after[0]), true);
  assert.deepEqual(cellsOf(after[0]), []);
  assert.ok(reachableCells(after, after[1]).includes(cell(0, 2)));
  assert.equal(isExitOpen(after), false);
  assert.equal(canMoveTo(after, 'ambulance', 2, 2), false);
  assert.equal(pieces[0].row, 3);
});

test('level ends in any order', () => {
  const start = [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 3, 0, [3, 3]), createPiece('tub', 'h', 0, 0)];
  assert.equal(isSolved(start), false);
  const ambulanceFirst = putPiece(start, 'ambulance', 0, 2);
  assert.equal(isSolved(ambulanceFirst), false);
  assert.equal(isSolved(putPiece(ambulanceFirst, 'bike', 3, 3)), true);
  const bikeFirst = putPiece(start, 'bike', 3, 3);
  assert.equal(isHome(bikeFirst[1]), true);
  assert.equal(isSolved(bikeFirst), false);
  assert.equal(isSolved(putPiece(bikeFirst, 'ambulance', 0, 2)), true);
});

test('vehicle table matches the design', () => {
  const table = Object.entries(VEHICLES).map(([kind, { length, hasGoal }]) => [kind, length, hasGoal]);
  assert.deepEqual(table, [
    ['ambulance', 2, false], ['bus', 3, true], ['fire', 3, true], ['gelato', 2, true],
    ['bike', 1, true], ['scooter', 1, true], ['cart', 1, true], ['cow', 1, true], ['car', 2, false],
    ['teacher', 2, false], ['taxi', 2, false], ['tub', 2, false], ['sofa', 2, false],
    ['dino', 2, false], ['hotdog', 3, false], ['banana', 3, false], ['penguin', 1, false],
  ]);
  assert.deepEqual(createPiece('bus', 'v', 0, 1, [2, 1]), { id: 'bus', kind: 'bus', length: 3, axis: 'v', row: 0, col: 1, goal: [2, 1] });
  assert.equal('goal' in createPiece('taxi', 'h', 0, 0), false);
});
