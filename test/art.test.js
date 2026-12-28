import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FENCES } from '../site/art/fences.js';
import { drawBadge, drawBarrier, drawBubble, drawGoal, drawGround } from '../site/art/ground.js';
import { NAMES, TARGETS, VOICES, drawCheck, drawPiece } from '../site/art/vehicles.js';
import { PAGES } from '../site/awards.js';
import { LEVELS } from '../site/levels.js';
import { VEHICLES } from '../site/rules.js';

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
    assert.doesNotMatch(drawGround(fence), BROKEN, fence);
  });
});

test('two different drawings never use the same id', () => {
  const vehicles = Object.keys(VEHICLES).map((kind) => drawPiece(kind, VEHICLES[kind].length, 'h'));
  const goals = shapes.filter(({ goal }) => goal).flatMap((piece) => [drawGoal(piece), drawBadge(piece)]);
  const ids = [...vehicles, ...goals, drawGround('hedge'), drawBarrier(), drawBubble(), drawCheck()].flatMap(idsOf);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
});
