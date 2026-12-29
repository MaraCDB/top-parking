import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawLevelsScene } from '../site/art/levels-scene.js';
import { drawScene } from '../site/art/scene.js';
import { roundTree } from '../site/art/scenery.js';
import { LEVELS } from '../site/levels.js';
import { createState } from '../site/save.js';
import { levelsHtml } from '../site/screens/levels.js';

const stateAfter = (count) => ({
  ...createState(),
  levels: Object.fromEntries(LEVELS.slice(0, count).map(({ id }) => [id, { alone: true, exact: false }])),
});
const statusesAfter = (count) => levelsHtml(stateAfter(count)).match(/<button.*?<\/button>/gs).map((button, index) => {
  const [, number, status] = button.match(/aria-label="Livello (\d+), ([^"]+)"/);
  assert.equal(Number(number), index + 1);
  assert.equal(button.includes('is-tick'), status === 'finito');
  assert.equal(button.includes('is-padlock'), status === 'chiuso');
  assert.equal(button.includes('aria-disabled="true"'), status === 'chiuso');
  return status;
});
const closed = (count) => Array(count).fill('chiuso');

test('levels show three states', () => {
  assert.deepEqual(statusesAfter(0), ['da fare', ...closed(29)]);
  assert.deepEqual(statusesAfter(1), ['finito', 'da fare', ...closed(28)]);
  assert.deepEqual(statusesAfter(30), Array(30).fill('finito'));
});

test('only the levels done in the fewest moves have a target', () => {
  const state = stateAfter(3);
  state.levels[LEVELS[1].id] = { alone: true, exact: true };
  const buttons = levelsHtml(state).match(/<button.*?<\/button>/gs);
  assert.deepEqual(buttons.flatMap((button, index) => (button.includes('is-target') ? [index] : [])), [1]);
  assert.match(buttons[1], /is-tick/);
  assert.match(buttons[1], /aria-label="Livello 2, finito con il minor numero di mosse"/);
});

test('levels change colour every five and only the next one is yellow', () => {
  const classes = [...levelsHtml(stateAfter(7)).matchAll(/ class="(group[^"]*)"/g)].map(([, names]) => names);
  const groups = Array.from({ length: 6 }, (_, group) => Array(5).fill(`group-${group + 1}`)).flat();
  assert.deepEqual(classes, groups.with(7, 'group-2 is-todo'));
});

test('the home scene has one car park in portrait and two in landscape', () => {
  const countLots = (scene) => scene.split('stroke="#e6f2c9" stroke-width="7"').length - 1;
  [[false, 1], [true, 2]].forEach(([isLandscape, lots]) => {
    const scene = drawScene({ isLandscape });
    assert.equal(countLots(scene), lots);
    assert.doesNotMatch(scene, /undefined|NaN/);
  });
});

test('the scene of the level list keeps the road and the plants only where there is room', () => {
  const lot = { left: 20, right: 460, top: 330, bottom: 780, columns: 5, rows: 6 };
  const roomy = drawLevelsScene({ width: 480, height: 860, horizon: 180, lot });
  const tight = drawLevelsScene({ width: 480, height: 800, horizon: 280, lot });
  const count = (scene, drawing) => scene.split(drawing).length - 1;
  const roadStripes = 'stroke-dasharray="24 24"';
  assert.deepEqual([roomy, tight].map((scene) => count(scene, roadStripes)), [1, 0]);
  assert.deepEqual([roomy, tight].map((scene) => count(scene, roundTree)), [1, 0]);
  [roomy, tight].forEach((scene) => assert.doesNotMatch(scene, /undefined|NaN/));
});
