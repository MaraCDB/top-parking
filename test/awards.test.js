import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, collectNew, describe, isFenceWon, isWon, recordWin } from '../site/awards.js';
import { LEVELS } from '../site/levels.js';
import { createPiece } from '../site/rules.js';
import { createState } from '../site/save.js';

const firstMockup = {
  id: LEVELS[0].id,
  best: 4,
  pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 3, 0, [3, 3]), createPiece('tub', 'h', 0, 1), createPiece('taxi', 'h', 2, 1)],
};
const thirdMockup = {
  id: LEVELS[1].id,
  best: 9,
  pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('bus', 'v', 2, 4, [0, 4]), createPiece('bike', 'v', 2, 3, [3, 1]),
    createPiece('cow', 'v', 1, 3, [2, 3]), createPiece('tub', 'h', 0, 3), createPiece('hotdog', 'v', 2, 1), createPiece('teacher', 'h', 1, 1)],
};
const awards = PAGES.flatMap((page) => page.awards);
const findAward = (id) => awards.find((award) => award.id === id);
const wonIds = (state) => awards.filter((award) => isWon(state, award)).map(({ id }) => id);
const win = (state, level, moves = level.best, usedHint = false) => recordWin(state, { level, moves, usedHint });
const playAll = (state) => LEVELS.reduce((current, level) => win(current, level), state);
const idsOf = (pageId) => PAGES.find(({ id }) => id === pageId).awards.map(({ id }) => id);

function freeze(value) {
  Object.values(value).filter((child) => typeof child === 'object').forEach(freeze);
  return Object.freeze(value);
}

test('the album has four pages of six different awards', () => {
  assert.deepEqual(PAGES.map((page) => [page.id, page.name, page.fence, page.awards.length]), [
    ['vehicles', 'Mezzi', 'tires', 6], ['meetings', 'Incontri', 'ducks', 6],
    ['levels', 'Livelli', 'sunflowers', 6], ['moves', 'Mosse', 'candies', 6],
  ]);
  assert.equal(new Set(awards.map(({ id }) => id)).size, 24);
  assert.deepEqual(wonIds(createState()), []);
});

test('awards follow the finished levels', () => {
  let state = win(createState(), firstMockup, 4, true);
  assert.deepEqual(wonIds(state), []);
  state = win(state, firstMockup, 5);
  assert.deepEqual(wonIds(state), []);
  state = win(state, firstMockup, 4);
  assert.deepEqual(wonIds(state), ['exact']);
  state = win(state, thirdMockup, 60);
  assert.deepEqual(wonIds(state), ['teacher', 'exact', 'tour']);
  assert.deepEqual([state.moves, state.longest, Object.keys(state.levels).length], [73, 60, 2]);
});

test('every award can be won, each at its own number', () => {
  const targets = {
    ambulance: 20, bus: 10, bike: 10, cow: 5, fire: 5, gelato: 5, teacher: 1, tub: 5, sofa: 5, dino: 5, scooter: 5, everyone: 17,
    started: 5, halfway: 15, finished: 30, alone: 10, exact: 1, perfect: 10, hundred: 100, thousand: 1000, tour: 60, undo: 25, hint: 10, restart: 10,
  };
  assert.deepEqual(Object.fromEntries(awards.map(({ id, target }) => [id, target])), targets);
  let state = createState();
  for (let round = 0; round < 5; round += 1) state = playAll(state);
  const full = { ...state, longest: 60, undos: 25, hints: 10, restarts: 10 };
  assert.equal(wonIds(full).length, 24);
  const almost = { ...full, longest: 59, undos: 24, hints: 9, restarts: 9, moves: 999 };
  assert.deepEqual(awards.filter((award) => !isWon(almost, award)).map(({ id }) => id), ['thousand', 'tour', 'undo', 'hint', 'restart']);
});

test('a replay counts vehicles and moves but not the level twice', () => {
  const state = win(win(createState(), firstMockup, 6), firstMockup, 7);
  assert.deepEqual(state.rides, { ambulance: 2, bike: 2, tub: 2, taxi: 2 });
  assert.deepEqual([state.moves, state.longest], [13, 7]);
  assert.deepEqual(state.levels, { [firstMockup.id]: { alone: true, exact: false } });
});

test('a hint blocks alone and exact', () => {
  const hinted = win(createState(), firstMockup, 4, true);
  assert.deepEqual(hinted.levels[firstMockup.id], { alone: false, exact: false });
  const unaided = win(hinted, firstMockup, 4);
  assert.deepEqual(unaided.levels[firstMockup.id], { alone: true, exact: true });
  const hintedAgain = win(unaided, firstMockup, 9, true);
  assert.deepEqual(hintedAgain.levels[firstMockup.id], { alone: true, exact: true });
});

test('an award is announced once', () => {
  const first = collectNew(win(createState(), firstMockup));
  assert.deepEqual(first.awards, [findAward('exact')]);
  assert.deepEqual(first.state.won, ['exact']);
  assert.deepEqual(collectNew(first.state).awards, []);
  const later = collectNew({ ...win(first.state, thirdMockup), undos: 25 });
  assert.deepEqual(later.awards.map(({ id }) => id), ['teacher', 'undo']);
  assert.deepEqual(later.state.won, ['exact', 'teacher', 'undo']);
  assert.deepEqual(collectNew(later.state).awards, []);
});

test('the given state never changes', () => {
  const state = freeze(win(createState(), firstMockup));
  assert.doesNotThrow(() => collectNew(freeze(win(state, firstMockup))));
  assert.equal(state.rides.ambulance, 1);
});

test('one full run wins Mezzi and Incontri', () => {
  const won = wonIds(playAll(createState()));
  for (const id of [...idsOf('vehicles'), ...idsOf('meetings')]) assert.ok(won.includes(id), id);
});

test('a fence comes with its whole page', () => {
  const start = createState();
  const played = playAll(start);
  const fences = ['hedge', 'tires', 'ducks', 'sunflowers', 'candies', 'constructor', undefined];
  assert.deepEqual(fences.filter((fence) => isFenceWon(start, fence)), ['hedge']);
  assert.deepEqual(fences.filter((fence) => isFenceWon(played, fence)), ['hedge', 'tires', 'ducks', 'sunflowers']);
  assert.equal(isFenceWon({ ...played, rides: { ...played.rides, bus: 9 } }, 'tires'), false);
});

test('texts show the progress', () => {
  const state = win(createState(), firstMockup, 7);
  assert.equal(describe(state, findAward('ambulance')), 'Fai uscire 20 ambulanze: 1\u00a0di\u00a020');
  assert.equal(describe(state, findAward('tour')), 'Finisci un livello con 60 mosse o più: record\u00a07');
  assert.equal(describe(state, findAward('teacher')), 'Trova l’auto della maestra');
});

test('the green car counts as the car', () => {
  const level = { id: 'two cars', best: 1, pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('carGreen', 'h', 0, 0)] };
  assert.deepEqual(win(createState(), level).rides, { ambulance: 1, car: 1 });
  assert.equal(findAward('everyone').target, 17);
});
