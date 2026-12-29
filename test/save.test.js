import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectNew, recordWin } from '../site/awards.js';
import { LEVELS } from '../site/levels.js';
import { SAVE_KEY, createState, createStore, hasProgress, isLevelOpen, nextLevel, repairState, resetState } from '../site/save.js';

const finish = (state, level) => recordWin(state, { level, moves: level.best, usedHint: false });
const openLevels = (state) => LEVELS.map((_, index) => index).filter((index) => isLevelOpen(state, index));
const playedOnce = collectNew(LEVELS.reduce(finish, createState())).state;
const fullState = { ...playedOnce, undos: 3, hints: 2, restarts: 1, fence: 'ducks', sound: false };

function createStorage(saved) {
  const values = new Map(saved === undefined ? [] : [[SAVE_KEY, saved]]);
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('every damaged field is repaired alone', () => {
  const damaged = [null, 'text', [], NaN, -3, '12', 1.5, Infinity, true, undefined];
  for (const count of ['moves', 'longest', 'undos', 'hints', 'restarts']) {
    for (const value of damaged) {
      assert.deepEqual(repairState({ ...fullState, [count]: value }), { ...fullState, [count]: 0 }, `${count} ${value}`);
    }
  }
  for (const value of [null, 'text', [], NaN, -3, '12', undefined]) {
    assert.deepEqual(repairState({ ...fullState, levels: value }), { ...fullState, levels: {} }, `levels ${value}`);
    assert.deepEqual(repairState({ ...fullState, rides: value }), { ...fullState, rides: {}, fence: 'hedge' }, `rides ${value}`);
    assert.deepEqual(repairState({ ...fullState, fence: value }), { ...fullState, fence: 'hedge' }, `fence ${value}`);
    assert.deepEqual(repairState({ ...fullState, sound: value }), { ...fullState, sound: true }, `sound ${value}`);
    const { won, ...others } = repairState({ ...fullState, won: value });
    assert.deepEqual([...won].sort(), [...fullState.won].sort(), `won ${value}`);
    assert.deepEqual({ ...others, won: fullState.won }, fullState, `won ${value}`);
    assert.deepEqual(repairState({ ...fullState, rides: { ...fullState.rides, car: value } }), {
      ...fullState, rides: { ...fullState.rides, car: 0 }, fence: 'hedge',
    }, `car ${value}`);
    const { p001 } = repairState({ ...fullState, levels: { ...fullState.levels, p001: { alone: value, exact: true } } }).levels;
    assert.deepEqual(p001, { alone: false, exact: true }, `alone ${value}`);
    assert.deepEqual(repairState({ ...fullState, levels: { ...fullState.levels, p001: value } }), {
      ...fullState, levels: { ...fullState.levels, p001: { alone: false, exact: false } },
    });
  }
});

test('a save that is not an object starts a new game', () => {
  for (const value of [null, undefined, 'text', [], NaN, -3, '12', {}]) assert.deepEqual(repairState(value), createState());
});

test('unknown and dangerous ids are dropped', () => {
  const dangerous = '"__proto__": {"alone": true}, "constructor": 5, "toString": 5, "p999": {"alone": true}, "tractor": 5';
  const saved = JSON.parse(`{${dangerous}, "levels": {${dangerous}}, "rides": {${dangerous}},
    "won": ["__proto__", "constructor", "p999", null, {}, "undo", "undo"], "fence": "constructor"}`);
  const state = repairState(saved);
  assert.deepEqual(state, { ...createState(), won: ['undo'] });
  assert.equal(Object.getPrototypeOf(state.levels), Object.prototype);
  assert.equal({}.alone, undefined);
});

test('earned awards are added unannounced and a fence must be won', () => {
  const state = repairState({ ...fullState, won: ['undo'] });
  assert.deepEqual(new Set(state.won), new Set(['undo', ...fullState.won]));
  assert.deepEqual(collectNew(state).awards, []);
  assert.equal(repairState({ fence: 'ducks' }).fence, 'hedge');
  assert.equal(repairState({ ...fullState, fence: 'candies' }).fence, 'hedge');
});

test('a full save survives a round trip', () => {
  const storage = createStorage();
  const changes = [];
  const store = createStore({ storage, onChange: (state) => changes.push(state) });
  assert.deepEqual(store.get(), createState());
  store.set(fullState);
  assert.deepEqual(store.get(), fullState);
  assert.deepEqual(changes, [fullState]);
  assert.deepEqual(createStore({ storage }).get(), fullState);
});

test('a blocked storage still plays', () => {
  const block = () => { throw new Error('blocked'); };
  for (const storage of [{ getItem: block, setItem: block }, null, createStorage('{broken')]) {
    const changes = [];
    const store = createStore({ storage, onChange: (state) => changes.push(state) });
    assert.deepEqual(store.get(), createState());
    store.set(finish(store.get(), LEVELS[0]));
    assert.equal(nextLevel(store.get()), 1);
    assert.equal(changes.length, 1);
  }
});

test('levels open one after the other', () => {
  const start = createState();
  assert.deepEqual([openLevels(start), nextLevel(start)], [[0], 0]);
  const second = finish(start, LEVELS[0]);
  assert.deepEqual([openLevels(second), nextLevel(second)], [[0, 1], 1]);
  const skipping = finish(finish(second, LEVELS[1]), LEVELS[3]);
  assert.deepEqual([openLevels(skipping), nextLevel(skipping)], [[0, 1, 2, 3, 4], 2]);
  assert.deepEqual([openLevels(fullState).length, nextLevel(fullState)], [30, null]);
  assert.deepEqual([isLevelOpen(fullState, 30), isLevelOpen(fullState, -1)], [false, false]);
});

test('rides of a kind that is not counted are forgotten', () => {
  assert.deepEqual(repairState({ ...createState(), rides: { car: 2, carGreen: 3 } }).rides, { car: 2 });
});

test('a save from the old order keeps what was finished and opens the first level still to do', () => {
  const oldOrder = Array.from({ length: 30 }, (_, index) => `p${String(index + 1).padStart(3, '0')}`);
  const known = LEVELS.map(({ id }) => id);
  for (let count = 1; count <= 30; count += 1) {
    const levels = Object.fromEntries(oldOrder.slice(0, count).map((id) => [id, { alone: true, exact: false }]));
    const state = repairState({ ...createState(), levels, moves: 50 });
    const kept = oldOrder.slice(0, count).filter((id) => known.includes(id));
    assert.deepEqual(Object.keys(state.levels).sort(), kept.sort(), `${count}`);
    assert.equal(state.moves, 50);
    LEVELS.forEach(({ id }, index) => {
      if (kept.includes(id)) assert.ok(isLevelOpen(state, index), `${count} ${id}`);
    });
    const next = LEVELS.findIndex(({ id }) => !kept.includes(id));
    assert.equal(nextLevel(state), next);
    assert.ok(isLevelOpen(state, next));
  }
});

test('starting again erases everything but the sound', () => {
  assert.deepEqual(resetState(fullState), { ...createState(), sound: false });
  assert.deepEqual(resetState({ ...fullState, sound: true }), createState());
  const storage = createStorage(JSON.stringify(fullState));
  const store = createStore({ storage });
  store.set(resetState(store.get()));
  assert.deepEqual(createStore({ storage }).get(), { ...createState(), sound: false });
});

test('there is progress to lose from the first finished level', () => {
  assert.equal(hasProgress({ ...createState(), moves: 12, undos: 2 }), false);
  assert.equal(hasProgress(finish(createState(), LEVELS[0])), true);
});
