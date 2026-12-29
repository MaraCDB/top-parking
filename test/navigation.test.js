import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNavigation } from '../site/navigation.js';

function setUp({ levelUnderway = null, isBoxOpen = false } = {}) {
  const calls = [];
  const note = (name) => (detail) => { calls.push(detail === undefined ? name : `${name} ${detail}`); };
  const screens = {
    home: { focus: note('focus home'), closeBox: () => isBoxOpen, isBoxOpen },
    levels: { render: note('list') },
    album: { open: note('album') },
    play: { start: note('start'), resume: note('resume'), stop: note('stop'), levelUnderway },
  };
  const navigation = createNavigation({ show: note('show'), screens });
  return { navigation, takeCalls: () => calls.splice(0) };
}

test('the level list always leads back to the home', () => {
  [null, 4].forEach((levelUnderway) => {
    const { navigation, takeCalls } = setUp({ levelUnderway });
    navigation.openLevels();
    assert.deepEqual(takeCalls(), ['show levels', 'list']);
    navigation.openHome();
    assert.deepEqual(takeCalls(), ['show home', 'focus home']);
    navigation.openFromGame('levels');
    assert.deepEqual(takeCalls(), ['stop', 'show levels', 'list']);
    navigation.openHome();
    assert.deepEqual(takeCalls(), ['show home', 'focus home']);
  });
});

test('choosing again the level under way resumes it', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  navigation.openFromGame('levels');
  takeCalls();
  navigation.startLevel(4);
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
});

test('choosing again a finished or untouched level starts it', () => {
  const { navigation, takeCalls } = setUp();
  navigation.openFromGame('levels');
  takeCalls();
  navigation.startLevel(4);
  assert.deepEqual(takeCalls(), ['show game', 'start 4']);
});

test('choosing another level starts it', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  navigation.openFromGame('levels');
  takeCalls();
  navigation.startLevel(0);
  assert.deepEqual(takeCalls(), ['show game', 'start 0']);
});

test('the home forgets the level under way', () => {
  const leavings = [
    (navigation) => navigation.openFromGame('home'),
    (navigation) => { navigation.openFromGame('levels'); navigation.openHome(); },
  ];
  leavings.forEach((leave) => {
    const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
    leave(navigation);
    navigation.openLevels();
    takeCalls();
    navigation.startLevel(4);
    assert.deepEqual(takeCalls(), ['show game', 'start 4']);
  });
});

test('the album opened from the game gives back the attempt', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  navigation.openFromGame('album', 2);
  assert.deepEqual(takeCalls(), ['stop', 'show album', 'album 2']);
  navigation.closeAlbum();
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
});

test('the album opened from the levels goes back there and keeps the level under way', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  navigation.openFromGame('album');
  navigation.closeAlbum();
  navigation.openFromGame('levels');
  takeCalls();
  navigation.openAlbumFromLevels();
  assert.deepEqual(takeCalls(), ['show album', 'album']);
  navigation.closeAlbum();
  assert.deepEqual(takeCalls(), ['show levels', 'list']);
  navigation.startLevel(4);
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
});

test('going back closes the album or goes home, and stops there', () => {
  const { navigation, takeCalls } = setUp();
  assert.equal(navigation.goBack(), false);
  assert.deepEqual(takeCalls(), []);
  navigation.openLevels();
  navigation.openAlbumFromLevels();
  takeCalls();
  assert.equal(navigation.goBack(), true);
  assert.deepEqual(takeCalls(), ['show levels', 'list']);
  assert.equal(navigation.goBack(), true);
  assert.deepEqual(takeCalls(), ['show home', 'focus home']);
  navigation.startLevel(0);
  navigation.openFromGame('album');
  takeCalls();
  assert.equal(navigation.goBack(), true);
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
  assert.equal(navigation.goBack(), true);
  assert.deepEqual(takeCalls(), ['stop', 'show home', 'focus home']);
  assert.equal(navigation.goBack(), false);
});

test('going back on the home answers no to the open box', () => {
  assert.equal(setUp({ isBoxOpen: true }).navigation.goBack(), true);
});

test('the steps back lead from the album to the game, to the levels, to the home', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  assert.equal(navigation.depth, 0);
  navigation.openLevels();
  assert.equal(navigation.depth, 1);
  navigation.startLevel(4);
  assert.equal(navigation.depth, 2);
  navigation.openFromGame('album');
  assert.equal(navigation.depth, 3);
  const steps = [['show game', 'resume'], ['stop', 'show levels', 'list'], ['show home', 'focus home']];
  steps.forEach((calls, index) => {
    takeCalls();
    navigation.goToPrevious();
    assert.deepEqual(takeCalls(), calls);
    assert.equal(navigation.depth, 2 - index);
  });
  navigation.openLevels();
  navigation.openAlbumFromLevels();
  assert.equal(navigation.depth, 2);
  assert.equal(setUp({ isBoxOpen: true }).navigation.depth, 1);
});

test('a level left by going to the previous screen can be resumed', () => {
  const { navigation, takeCalls } = setUp({ levelUnderway: 4 });
  navigation.startLevel(4);
  navigation.goToPrevious();
  takeCalls();
  navigation.startLevel(4);
  assert.deepEqual(takeCalls(), ['show game', 'resume']);
});

test('a level is under way in the game, in the album over it and in the list, until the home', () => {
  const { navigation } = setUp({ levelUnderway: 0 });
  assert.equal(navigation.isLevelUnderway, false);
  navigation.startLevel(0);
  assert.equal(navigation.isLevelUnderway, true);
  navigation.openFromGame('album');
  assert.equal(navigation.isLevelUnderway, true);
  navigation.closeAlbum();
  navigation.openFromGame('levels');
  assert.equal(navigation.isLevelUnderway, true);
  navigation.openAlbumFromLevels();
  assert.equal(navigation.isLevelUnderway, true);
  navigation.closeAlbum();
  navigation.openHome();
  assert.equal(navigation.isLevelUnderway, false);
});

test('a finished or untouched level is not under way', () => {
  const { navigation } = setUp();
  navigation.startLevel(0);
  assert.equal(navigation.isLevelUnderway, false);
  navigation.openFromGame('album');
  assert.equal(navigation.isLevelUnderway, false);
});
