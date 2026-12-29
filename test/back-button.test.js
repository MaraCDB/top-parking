import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectBackButton } from '../site/back-button.js';

function setUp({ entries = [null], depth = 0 } = {}) {
  const page = { entries, index: entries.length - 1, hasLeft: false };
  const waiting = [];
  let onPopState;
  const travel = (steps) => {
    if (page.index + steps < 0) {
      page.hasLeft = true;
      return;
    }
    page.index += steps;
    onPopState({ state: page.entries[page.index] });
  };
  const history = {
    get state() { return page.entries[page.index]; },
    pushState(state) { page.entries.splice(page.index += 1, Infinity, state); },
    go(steps) { waiting.push(() => travel(steps)); },
  };
  const move = (newDepth) => {
    navigation.depth = newDepth;
    follow();
  };
  const navigation = { depth, goToPrevious() { move(navigation.depth - 1); } };
  const settle = () => { while (waiting.length) waiting.shift()(); };
  const follow = connectBackButton({ history, listen: (type, listener) => { if (type === 'popstate') onPopState = listener; }, navigation });
  const pressBack = (steps = 1) => {
    travel(-steps);
    settle();
  };
  return { page, navigation, move, settle, travel, pressBack };
}

test('back goes to the previous screen and leaves only from the home', () => {
  const { page, navigation, move, pressBack } = setUp();
  [1, 2, 3].forEach(move);
  [2, 1, 0].forEach((depth) => {
    pressBack();
    assert.equal(navigation.depth, depth);
    assert.equal(page.hasLeft, false);
  });
  pressBack();
  assert.equal(page.hasLeft, true);
});

test('going home with the button on the screen leaves nothing to go back through', () => {
  const { page, move, settle, pressBack } = setUp();
  [1, 2, 0].forEach(move);
  settle();
  assert.equal(page.index, 0);
  pressBack();
  assert.equal(page.hasLeft, true);
});

test('a new screen opened before the history has gone back is counted', () => {
  const { page, navigation, move, settle, pressBack } = setUp();
  [1, 0, 1, 2].forEach(move);
  settle();
  assert.equal(page.index, 2);
  pressBack();
  assert.equal(navigation.depth, 1);
});

test('several steps back at once close as many screens', () => {
  const { page, navigation, move, pressBack } = setUp();
  [1, 2, 3].forEach(move);
  pressBack(3);
  assert.equal(navigation.depth, 0);
  assert.equal(page.index, 0);
});

test('forward changes nothing', () => {
  const { page, navigation, move, settle, travel, pressBack } = setUp();
  [1, 2].forEach(move);
  pressBack();
  travel(1);
  settle();
  assert.equal(navigation.depth, 1);
  assert.equal(page.index, 1);
});

test('a page loaded again starts from the home without old steps', () => {
  const { page, settle, pressBack } = setUp({ entries: [null, { depth: 1 }, { depth: 2 }] });
  settle();
  assert.equal(page.index, 0);
  pressBack();
  assert.equal(page.hasLeft, true);
});
