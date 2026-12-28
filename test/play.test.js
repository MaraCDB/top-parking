import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAttempt } from '../site/attempt.js';
import { PAGES } from '../site/awards.js';
import { VEHICLES, canMoveTo, createPiece } from '../site/rules.js';
import { createState } from '../site/save.js';
import { createPointerFollower } from '../site/screens/drag.js';
import { awardTexts, vehicleLabel, winText } from '../site/screens/play-texts.js';
import { createDrag, hintText, moveWithArrow } from '../site/screens/play.js';

const createBoard = () => createAttempt({
  id: 'test',
  pieces: [createPiece('ambulance', 'v', 3, 2), createPiece('bike', 'v', 4, 0, [0, 4]), createPiece('taxi', 'h', 1, 1)],
});
const pieceOf = (attempt, id) => attempt.pieces.find((piece) => piece.id === id);

test('drag stays on the free cells', () => {
  const attempt = createBoard();
  const taxi = createDrag(attempt, 'taxi', { x: 150, y: 150 });
  assert.deepEqual(taxi.move({ x: 190, y: 480 }), { row: 1, col: 1.4 });
  assert.deepEqual(taxi.move({ x: 900, y: 150 }), { row: 1, col: 3 });
  assert.deepEqual(taxi.move({ x: -900, y: 150 }), { row: 1, col: 0 });

  const ambulance = createDrag(attempt, 'ambulance', { x: 250, y: 350 });
  assert.deepEqual(ambulance.move({ x: 250, y: -900 }), { row: 2, col: 2 });

  const bike = createDrag(attempt, 'bike', { x: 50, y: 450 });
  assert.deepEqual(bike.move({ x: 450, y: 50 }), { row: 0, col: 4 });
  assert.deepEqual(bike.move({ x: 250, y: 350 }), { row: 0, col: 4 });
  assert.deepEqual(bike.move({ x: 550, y: 350 }), { row: 0, col: 4 });
});

test('an interrupted drag lands on a valid cell', () => {
  const attempt = createBoard();
  [['taxi', { x: 150, y: 150 }], ['ambulance', { x: 250, y: 350 }], ['bike', { x: 50, y: 450 }]].forEach(([id, start]) => {
    [-250, -150, -50, 50, 150, 250].forEach((shift) => {
      const drag = createDrag(attempt, id, start);
      drag.move({ x: start.x + shift, y: start.y + shift });
      const { row, col } = drag.drop();
      const piece = pieceOf(attempt, id);
      const isStill = row === piece.row && col === piece.col;
      assert.ok(isStill || canMoveTo(attempt.pieces, id, row, col), `${id} ${shift}`);
    });
  });
});

test('a vehicle that has left or a finished level cannot be dragged', () => {
  const attempt = createAttempt({ id: 'test', pieces: [createPiece('ambulance', 'v', 1, 2), createPiece('bike', 'v', 4, 0, [0, 4])] });
  const drag = createDrag(attempt, 'ambulance', { x: 250, y: 150 });
  drag.move({ x: 250, y: -900 });
  const { row, col } = drag.drop();
  assert.equal(attempt.move('ambulance', row, col).hasLeft, true);
  assert.equal(createDrag(attempt, 'ambulance', { x: 250, y: 50 }), null);
  attempt.move('bike', 0, 4);
  assert.equal(createDrag(attempt, 'bike', { x: 450, y: 50 }), null);
});

test('a second pointer is ignored', () => {
  const attempt = createBoard();
  const drops = [];
  const pointer = createPointerFollower({
    grab: ({ id, ...point }) => createDrag(attempt, id, point),
    toPoint: ({ x, y }) => ({ x, y }),
    onMove: () => {},
    onDrop: (place) => drops.push(place),
  });
  pointer.down({ pointerId: 1, id: 'taxi', x: 150, y: 150 });
  pointer.down({ pointerId: 2, id: 'bike', x: 50, y: 450 });
  pointer.move({ pointerId: 2, x: 450, y: 50 });
  pointer.release({ pointerId: 2 });
  assert.equal(pointer.isHolding, true);
  assert.deepEqual(drops, []);
  pointer.move({ pointerId: 1, x: 250, y: 150 });
  pointer.release({ pointerId: 1 });
  pointer.release({ pointerId: 1 });
  assert.deepEqual(drops, [{ row: 1, col: 2 }]);
  assert.equal(pointer.isHolding, false);
});

test('arrow keys move the focused vehicle', () => {
  const attempt = createBoard();
  assert.ok(moveWithArrow(attempt, 'taxi', 'ArrowRight'));
  assert.equal(pieceOf(attempt, 'taxi').col, 2);
  assert.equal(moveWithArrow(attempt, 'taxi', 'ArrowDown'), null);
  assert.ok(moveWithArrow(attempt, 'ambulance', 'ArrowUp'));
  assert.equal(moveWithArrow(attempt, 'ambulance', 'ArrowUp'), null);
  assert.equal(pieceOf(attempt, 'ambulance').row, 2);
  assert.equal(attempt.moves, 2);
});

test('hint text', () => {
  assert.equal(hintText({ kind: 'bus', row: 0, col: 1 }, { row: 2, col: 1 }), 'Autobus: 2 caselle in giù.');
  assert.equal(hintText({ kind: 'ambulance', row: 1, col: 2 }, { row: 0, col: 2, isOut: true }), 'Ambulanza: fuori dal parcheggio.');
  assert.equal(hintText({ kind: 'bike', row: 3, col: 0 }, { row: 2, col: 2 }), 'Bicicletta: 1 casella in su e 2 caselle a destra.');
});

test('win text counts the moves and closes the last level', () => {
  assert.equal(winText(1, false), 'Tutto a posto! Hai fatto 1 mossa.');
  assert.equal(winText(12, false), 'Tutto a posto! Hai fatto 12 mosse.');
  assert.equal(winText(12, true), 'Hai sistemato tutti i parcheggi!');
});

test('a vehicle is described with name, position, movement and target', () => {
  assert.equal(vehicleLabel(createPiece('taxi', 'h', 1, 0)), 'Taxi, riga 2, colonna 1, scorre a destra e a sinistra');
  assert.equal(vehicleLabel(createPiece('bike', 'v', 4, 0, [0, 4])), 'Bicicletta, riga 5, colonna 1, va dappertutto, deve andare alla rastrelliera');
  assert.equal(vehicleLabel(createPiece('bike', 'v', 0, 4, [0, 4])), 'Bicicletta, riga 1, colonna 5, va dappertutto, a posto');
});

test('awards won together are all announced', () => {
  const [page] = PAGES;
  const [first, second] = page.awards;
  const some = awardTexts({ ...createState(), won: [first.id, second.id] }, [first, second]);
  assert.equal(some.heading, 'Nuove figurine!');
  assert.ok(some.titles.includes(first.title) && some.titles.includes(second.title));
  assert.equal(some.fence, '');
  const rides = Object.fromEntries(Object.keys(VEHICLES).map((kind) => [kind, 999]));
  const whole = awardTexts({ ...createState(), rides }, [first]);
  assert.equal(whole.heading, 'Pagina completa!');
  assert.match(whole.fence, /^Nuovo recinto: ./);
});
