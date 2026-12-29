import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FENCES } from '../site/art/fences.js';
import { createAttempt } from '../site/attempt.js';
import { PAGES } from '../site/awards.js';
import { LEVELS } from '../site/levels.js';
import { EXIT, canMoveTo, createPiece } from '../site/rules.js';
import { createState } from '../site/save.js';
import { createPointerFollower } from '../site/screens/drag.js';
import { announcementsOf, exitText, levelText, numberedText, vehicleLabel, voiceOf, winText } from '../site/screens/play-texts.js';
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

test('win text counts the moves and tells the fewest possible', () => {
  const level = { best: 9, isExact: false, isLast: false };
  assert.equal(winText({ ...level, moves: 12 }), 'Tutto a posto!\nHai fatto 12\u00a0mosse.\nSi può fare in 9.');
  assert.equal(winText({ ...level, moves: 12, isExact: true }), 'Tutto a posto!\nHai fatto 12\u00a0mosse.\nSi può fare in 9.');
  assert.equal(winText({ ...level, moves: 9, isExact: true }), 'Tutto a posto!\nHai fatto 9\u00a0mosse: neanche una di troppo!');
  assert.equal(winText({ ...level, moves: 9 }), 'Tutto a posto!\nHai fatto 9\u00a0mosse.\nPer il bersaglio riprova senza Aiuto.');
  assert.equal(winText({ ...level, moves: 1, best: 1, isExact: true }), 'Tutto a posto!\nHai fatto 1\u00a0mossa: neanche una di troppo!');
  assert.equal(winText({ ...level, moves: 12, isLast: true }), 'Hai sistemato tutti i parcheggi!\nHai fatto 12\u00a0mosse.\nSi può fare in 9.');
});

test('a vehicle is described with name, position, movement and target', () => {
  assert.equal(vehicleLabel(createPiece('taxi', 'h', 1, 0)), 'Taxi, riga 2, colonna 1, scorre a destra e a sinistra');
  assert.equal(vehicleLabel(createPiece('bike', 'v', 4, 0, [0, 4])), 'Bicicletta, riga 5, colonna 1, va dappertutto, deve andare alla rastrelliera');
  assert.equal(vehicleLabel(createPiece('bike', 'v', 0, 4, [0, 4])), 'Bicicletta, riga 1, colonna 5, va dappertutto, a posto');
});

test('each award has its own announcement, and the last of a complete page gives the fence', () => {
  const [page, meetings] = PAGES;
  const [first, second] = page.awards;
  const some = announcementsOf(createState(), [first, second]);
  assert.deepEqual(some.map(({ id, page: index, heading, title, fence }) => [id, index, heading, title, fence]), [
    [first.id, 0, 'Nuova figurina!', first.title, ''],
    [second.id, 0, 'Nuova figurina!', second.title, ''],
  ]);
  const rides = Object.fromEntries(page.awards.map(({ id }) => [id, 999]));
  const whole = announcementsOf({ ...createState(), rides }, [first, second, meetings.awards[0]]);
  assert.deepEqual(whole.map(({ heading }) => heading), ['Nuova figurina!', 'Pagina completa!', 'Nuova figurina!']);
  assert.deepEqual(whole.map(({ fence }) => fence), ['', `Nuovo recinto: ${FENCES[page.fence].name}`, '']);
  assert.equal(whole[2].page, 1);
});

test('the movement rule goes away and the second exit is announced once', () => {
  const rule = 'I mezzi lunghi scorrono, i piccoli vanno dappertutto.';
  LEVELS.forEach((level, index) => {
    const goal = index === 24
      ? 'Ora le uscite sono due: ambulanza al blu, pompieri al rosso. Autobus alla fermata, gelati agli ombrelloni, bici alla rastrelliera.'
      : level.goal;
    assert.equal(levelText(LEVELS, index), `${goal}${index < 15 ? ` ${rule}` : ''}`);
  });
});

test('the message starts with the number of the level', () => {
  assert.equal(numberedText(2, 'Ambulanza fuori.'), 'LIVELLO 3: Ambulanza fuori.');
  assert.equal(numberedText(2, ''), '');
});

test('with two exits the words say which one', () => {
  const exits = ['ambulance', 'fire'];
  const ambulance = createPiece('ambulance', 'v', 3, 2);
  const fire = createPiece('fire', 'v', 2, 4, EXIT);
  const gone = (piece) => ({ ...piece, isOut: true });
  assert.equal(hintText(fire, { row: 0, col: 4, isOut: true }, exits), 'Camion dei pompieri: fuori dalla sbarra rossa.');
  assert.match(vehicleLabel(ambulance, exits), /deve uscire dalla sbarra blu$/);
  assert.match(vehicleLabel(ambulance, ['ambulance']), /deve uscire dalla sbarra$/);
  assert.doesNotMatch(vehicleLabel(createPiece('fire', 'v', 0, 0)), /idranti/);
  assert.deepEqual([ambulance, fire].map((piece) => voiceOf(piece, exits)), ['Vado al blu!', 'Vado al rosso!']);
  assert.equal(voiceOf(ambulance, ['ambulance']), 'Nino nino!');
  assert.equal(exitText([ambulance, fire], [], 'goal'), 'goal');
  assert.equal(exitText([ambulance, fire], [fire], 'goal'), 'La sbarra rossa è alzata: i pompieri possono partire!');
  assert.match(exitText([ambulance, fire], [ambulance, fire], 'goal'), /^Le sbarre sono alzate/);
  assert.equal(exitText([gone(ambulance), fire], [], 'goal'), 'Ambulanza partita! Adesso fai uscire i pompieri dal rosso.');
  assert.equal(exitText([ambulance, gone(fire)], [], 'goal'), 'Pompieri partiti! Adesso fai uscire l’ambulanza dal blu.');
  assert.equal(exitText([gone(ambulance), gone(fire)], [], 'goal'), 'Ambulanza e pompieri partiti! Adesso sistema gli altri.');
  assert.equal(exitText([ambulance], [ambulance], 'goal'), 'La sbarra è alzata: l’ambulanza può partire!');
  assert.equal(exitText([gone(ambulance)], [], 'goal'), 'Ambulanza partita! Adesso sistema gli altri.');
});

test('drag and arrows use the size of the board and stop at the wrong exit', () => {
  const attempt = createAttempt({ size: 6, pieces: [createPiece('ambulance', 'v', 3, 4), createPiece('bike', 'v', 5, 0), createPiece('fire', 'v', 1, 2, EXIT)] });
  const drag = createDrag(attempt, 'ambulance', { x: 450, y: 350 });
  drag.move({ x: 450, y: -900 });
  assert.equal(attempt.move('ambulance', drag.drop().row, drag.drop().col).hasLeft, false);
  assert.equal(moveWithArrow(attempt, 'fire', 'ArrowUp').hasLeft, false);
  assert.deepEqual(createDrag(attempt, 'bike', { x: 50, y: 550 }).move({ x: 590, y: 590 }), { row: 5, col: 5 });
});
