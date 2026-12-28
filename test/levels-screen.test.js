import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawScene } from '../site/art/scene.js';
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

test('the home scene has one car park in portrait and two in landscape', () => {
  const countLots = (scene) => scene.split('stroke="#e6f2c9" stroke-width="7"').length - 1;
  [[false, 1], [true, 2]].forEach(([isLandscape, lots]) => {
    const scene = drawScene({ isLandscape });
    assert.equal(countLots(scene), lots);
    assert.doesNotMatch(scene, /undefined|NaN/);
  });
});
