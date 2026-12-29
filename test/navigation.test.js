import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNavigation } from '../site/navigation.js';

function setUp() {
  const calls = [];
  const note = (name) => (detail) => { calls.push(detail === undefined ? name : `${name} ${detail}`); };
  const screens = {
    home: { focus: note('focus home') },
    levels: { render: note('list') },
    play: { start: note('start'), resume: note('resume'), stop: note('stop') },
  };
  const navigation = createNavigation({ show: note('show'), screens });
  return { navigation, takeCalls: () => calls.splice(0) };
}

test('the home opens the level list, and going back returns to the home', () => {
  const { navigation, takeCalls } = setUp();
  navigation.openFromHome();
  assert.deepEqual(takeCalls(), ['show levels', 'list']);
  navigation.leaveLevels();
  assert.deepEqual(takeCalls(), ['show home', 'focus home']);
});

test('the level list opened from a game goes back to the waiting attempt', () => {
  const { navigation, takeCalls } = setUp();
  navigation.startLevel(4);
  assert.deepEqual(takeCalls(), ['show game', 'start 4']);
  navigation.openFromGame('levels');
  assert.deepEqual(takeCalls(), ['stop', 'show levels', 'list']);
  navigation.leaveLevels();
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
});

test('going home forgets the attempt', () => {
  const { navigation, takeCalls } = setUp();
  navigation.openFromGame('levels');
  navigation.leaveLevels();
  navigation.openFromGame('home');
  takeCalls();
  navigation.openFromHome();
  navigation.leaveLevels();
  assert.deepEqual(takeCalls(), ['show levels', 'list', 'show home', 'focus home']);
});
