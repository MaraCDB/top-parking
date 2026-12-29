import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FENCES } from '../site/art/fences.js';
import { drawBadge, drawBarrier, drawBubble, drawGoal, drawGround, viewOf } from '../site/art/ground.js';
import { NAMES, TARGETS, VOICES, drawCheck, drawPiece } from '../site/art/vehicles.js';
import { drawPlayScene, placePlants, placeStreet } from '../site/art/play-scene.js';
import { PAGES } from '../site/awards.js';
import { LEVELS } from '../site/levels.js';
import { VEHICLES } from '../site/rules.js';

const EXITS = ['ambulance', 'fire'];
const BROKEN = /undefined|NaN/;
const idsOf = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
const pieces = LEVELS.flatMap((level) => level.pieces);
const shapes = [...new Map(pieces.map((piece) => [`${piece.kind} ${piece.axis}`, piece])).values()];

test('every vehicle has a name, a bubble and a whole drawing', () => {
  Object.keys(VEHICLES).forEach((kind) => {
    assert.ok(NAMES[kind], kind);
    assert.ok(VOICES[kind], kind);
    ['h', 'v'].forEach((axis) => {
      const drawing = drawPiece(kind, VEHICLES[kind].length, axis);
      assert.match(drawing, /^<g.*<\/g>$/s, kind);
      assert.doesNotMatch(drawing, BROKEN, kind);
    });
  });
});

test('every vehicle with a place to reach says which one and has its drawing', () => {
  shapes.filter(({ goal }) => goal).forEach((piece) => {
    assert.ok(TARGETS[piece.kind], piece.kind);
    [drawGoal(piece), drawBadge(piece)].forEach((drawing) => {
      assert.ok(drawing.length > 0);
      assert.doesNotMatch(drawing, BROKEN, piece.kind);
    });
  });
});

test('every fence that can be won has a name and a whole drawing', () => {
  ['hedge', ...PAGES.map(({ fence }) => fence)].forEach((fence) => {
    assert.ok(FENCES[fence]?.name, fence);
    [5, 6].forEach((size) => assert.doesNotMatch(drawGround(fence, size, EXITS), BROKEN, fence));
  });
});

test('two different drawings never use the same id', () => {
  const vehicles = Object.keys(VEHICLES).map((kind) => drawPiece(kind, VEHICLES[kind].length, 'h'));
  const goals = shapes.filter(({ goal }) => goal).flatMap((piece) => [drawGoal(piece), drawBadge(piece)]);
  const ids = [...vehicles, ...goals, drawGround('hedge', 6, EXITS), ...EXITS.map(drawBarrier), drawBubble(), drawCheck()].flatMap(idsOf);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
});

test('a car park shows only its own exits, each with its barrier', () => {
  const one = drawGround('hedge', 5, ['ambulance']);
  const two = drawGround('hedge', 6, EXITS);
  assert.doesNotMatch(one, /#e8483f/);
  assert.match(one, /#4f9be8/);
  assert.match(two, /#e8483f/);
  assert.match(drawBarrier('fire'), /data-exit="fire" transform="translate\(200 0\)"/);
});

test('the fence closes up to the right of the blue exit without covering its barrier', () => {
  const armEnd = 312;
  const postReach = 35;
  [[5, ['ambulance'], 0.7], [6, EXITS, 0.36]].forEach(([size, exits, scale]) => {
    const posts = [...drawGround('hedge', size, exits).matchAll(/translate\(([\d.-]+) ([\d.-]+)\) scale/g)]
      .map(([, x, y]) => ({ x: Number(x), y: Number(y) }));
    const top = Math.min(...posts.map(({ y }) => y));
    const nearest = Math.min(...posts.filter(({ x, y }) => y === top && x > armEnd).map(({ x }) => x));
    const edge = nearest - postReach * scale;
    assert.ok(edge > armEnd && edge < armEnd + 6, `${size}: ${edge}`);
  });
});

test('cells stay large enough for a finger at 320 pixels', () => {
  [5, 6].forEach((size) => assert.ok(((320 - 32) / viewOf(size).width) * 100 >= 44, String(size)));
});

test('the scenery leaves the car park, the text and the buttons free', () => {
  const screens = [
    { width: 320, height: 568, lot: [16, 96, 304, 430] },
    { width: 375, height: 812, lot: [30, 200, 345, 570] },
    { width: 1024, height: 768, lot: [60, 60, 620, 700] },
    { width: 1440, height: 900, lot: [250, 150, 810, 790] },
  ];
  screens.forEach(({ width, height, lot: [left, top, right, bottom] }) => {
    const lot = { left, top, right, bottom };
    const footer = { left: 10, top: height - 54, right: width - 10, bottom: height - 10 };
    const street = placeStreet({ laneTop: top, cell: 48 });
    assert.ok(street.top < top && street.bottom > top, 'the lanes end on the street');
    assert.ok(street.horizon < street.top);
    const plants = placePlants({ width, height, lawnTop: street.bottom, taken: [lot, footer] });
    plants.forEach((plant) => {
      assert.ok(plant.left >= 0 && plant.right <= width && plant.top >= street.bottom && plant.bottom <= height);
      [lot, footer].forEach((box) => assert.ok(
        plant.right <= box.left || plant.left >= box.right || plant.bottom <= box.top || plant.top >= box.bottom,
      ));
    });
    assert.doesNotMatch(drawPlayScene({ width, height, street, taken: [lot, footer] }), BROKEN);
  });
});
