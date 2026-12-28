import { SIZE, STAR, parseLevel, findRange, moveVehicle, canExit } from './rules.js';
import { isSmall, reachableCells, rangeOf, putPiece, isExitOpen, isHome, isSolved } from './mix-rules.js';
import { findHint } from './hint.js';
import { EXAMPLES } from './boards.js';
import { PAGES, createStats, recordWin, isWon } from './awards.js';
import { FENCES } from './fences.js';
import { createAlbum } from './album.js';
import { drawSticker } from './stickers.js';
import { NAMES, drawVehicle, drawLetterCar, drawHedge, drawGround, drawBarrier, drawPiece, drawGoal, drawCheck, drawBubble, drawBadge } from './art.js';

const find = (selector) => document.querySelector(selector);
const board = find('#board');
const message = find('#message');
const MAZE_PAINT = { A: '#ff8a8a', B: '#ffc14d', C: '#6fc3ff', D: '#7ed9a7', E: '#c39bf0' };
const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

let lastWon = null;
let fenceName = null;
const stats = createStats();
const AWARDS = PAGES.flatMap(({ awards }) => awards);
const announced = new Set();
const announce = () => {
  const fresh = AWARDS.filter((award) => !announced.has(award.id) && isWon(stats, award));
  if (!fresh.length) return;
  fresh.forEach(({ id }) => announced.add(id));
  const pageOf = ({ id }) => PAGES.find(({ awards }) => awards.some((award) => award.id === id));
  const completing = fresh.find((award) => pageOf(award).awards.every((other) => isWon(stats, other)));
  lastWon = (completing ?? fresh[0]).id;
  const more = fresh.length === 1 ? '' : fresh.length === 2 ? ' e un’altra' : ` e altre ${fresh.length - 1}`;
  const [heading, detail] = completing
    ? ['Pagina completa!', `Nuovo recinto: ${FENCES[pageOf(completing).name].name}`]
    : [fresh.length === 1 ? 'Nuova figurina!' : 'Nuove figurine!', fresh[0].title + more];
  find('#prize').innerHTML = `${drawSticker(lastWon)}<span>${heading}<b>${detail}</b></span>`;
  find('#prize').hidden = false;
};

let levelIndex = 0;
let game;

const say = (text, isWin = false) => { message.textContent = text; message.classList.toggle('is-win', isWin); };
const elementOf = (id) => board.querySelector(`[data-id="${id}"]`);
const place = (element, x, y) => { element.style.transform = `translate(${x}px, ${y}px)`; };

function toBoard({ clientX, clientY }) {
  return new DOMPoint(clientX, clientY).matrixTransform(board.getScreenCTM().inverse());
}

function wrapVehicle(id, name, length, axis, drawing) {
  const [width, height] = axis === 'h' ? [length * 100, 100] : [100, length * 100];
  return `<g class="vehicle" data-id="${id}" tabindex="0" role="button" aria-label="${name}"><rect class="focus" x="2" y="2" width="${width - 4}" height="${height - 4}" rx="24"/>${drawing}<rect width="${width}" height="${height}" fill="transparent"/></g>`;
}

function startSliding(example) {
  const level = example.levels[levelIndex];
  const { hedges, vehicles } = parseLevel(level.rows);
  let list = vehicles;
  let isOver = false;
  const byId = (id) => list.find((vehicle) => vehicle.id === id);
  board.innerHTML = drawGround(true) + hedges.map(({ row, col }) => drawHedge(row, col)).join('')
    + list.map(({ id, length, axis }) => {
      const kind = id === STAR ? 'star' : level.kinds[id];
      const direction = axis === 'h' ? 'scorre a destra e a sinistra' : 'scorre in su e in giù';
      return wrapVehicle(id, `${NAMES[kind]}, ${direction}`, length, axis, drawVehicle(kind, length, axis));
    }).join('') + drawBarrier();
  const show = () => {
    list.forEach(({ id, row, col }) => place(elementOf(id), col * 100, row * 100));
    const isOpen = canExit(hedges, list);
    board.classList.toggle('is-open', isOpen);
    if (!isOver) say(isOpen ? 'La sbarra è alzata: porta su l’auto con la stella!' : example.rule);
  };
  const settle = (id, target) => {
    list = list.map((vehicle) => (vehicle.id === id ? moveVehicle(vehicle, target) : vehicle));
    isOver = id === STAR && target === 0;
    show();
    if (!isOver) return;
    say('Uscita! Grazie dell’aiuto!', true);
    elementOf(STAR).classList.add('is-leaving');
    place(elementOf(STAR), byId(STAR).col * 100, -420);
  };
  show();
  return {
    grab(id, point) {
      if (isOver) return null;
      const vehicle = byId(id);
      const isAcross = vehicle.axis === 'h';
      const { min, max } = findRange(hedges, list, vehicle);
      const origin = isAcross ? vehicle.col : vehicle.row;
      let current = origin;
      return {
        move(now) {
          const shift = (isAcross ? now.x - point.x : now.y - point.y) / 100;
          current = Math.min(max, Math.max(min, origin + shift));
          place(elementOf(id), (isAcross ? current : vehicle.col) * 100, (isAcross ? vehicle.row : current) * 100);
        },
        drop: () => settle(id, Math.round(current)),
      };
    },
    step(id, [down, right]) {
      const vehicle = byId(id);
      const change = vehicle.axis === 'h' ? right : down;
      if (isOver || !change) return;
      const { min, max } = findRange(hedges, list, vehicle);
      const target = (vehicle.axis === 'h' ? vehicle.col : vehicle.row) + change;
      if (target >= min && target <= max) settle(id, target);
    },
  };
}

const VOICES = { ambulance: 'Nino nino!', bus: 'Tutti a bordo!', bike: 'Drin drin!', cow: 'Muuu!', tub: 'Qua qua!', hotdog: 'Che fame!', taxi: 'Beep beep!', car: 'Beep beep!', teacher: 'Buongiorno!', fire: 'Uèèè uèèè!', gelato: 'Gelati!', scooter: 'Permesso!', sofa: 'Ron ron…', banana: 'Bananaaa!', dino: 'Roaaar!', penguin: 'Che caldo!' };
const TARGETS = { ambulance: 'deve uscire dalla sbarra', bus: 'deve andare alla fermata', bike: 'deve andare alla rastrelliera', cow: 'deve andare sul prato', fire: 'deve andare agli idranti', gelato: 'deve andare agli ombrelloni', scooter: 'deve andare al posto dei monopattini' };
let bubbleTimer;

function startMix({ levels }) {
  const rule = `${levels[levelIndex].goal} I mezzi lunghi scorrono, i piccoli vanno dappertutto.`;
  let pieces = levels[levelIndex].pieces;
  const history = [];
  let usedHint = false;
  const byId = (id) => pieces.find((piece) => piece.id === id);
  board.innerHTML = `<g id="ground">${drawGround(true, FENCES[fenceName])}</g>` + pieces.filter(({ goal }) => goal).map(drawGoal).join('')
    + pieces.map(({ id, kind, length, axis }) => {
      const movement = length === 1 ? 'va dappertutto' : axis === 'h' ? 'scorre a destra e a sinistra' : 'scorre in su e in giù';
      const name = [NAMES[kind], movement, TARGETS[kind]].filter(Boolean).join(', ');
      return wrapVehicle(id, name, length, axis, drawPiece(kind, length, axis) + drawCheck());
    }).join('') + pieces.filter((piece) => piece.goal).map(drawBadge).join('') + drawBarrier() + drawBubble();
  pieces.filter(isSmall).forEach(({ id }) => elementOf(id).classList.add('is-small'));
  const speak = ({ kind, row, col, length, axis }) => {
    const bubble = find('#bubble');
    const middle = col * 100 + (axis === 'h' ? length * 50 : 50);
    bubble.setAttribute('transform', `translate(${Math.min(462, Math.max(38, middle))} ${row * 100 + 4})`);
    bubble.querySelector('text').textContent = VOICES[kind];
    const { width } = bubble.querySelector('text').getBBox();
    bubble.querySelector('text').setAttribute('textLength', Math.min(width, 146));
    bubble.classList.add('is-shown');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('is-shown'), 900);
  };
  const countMoves = () => history.filter(({ id }, index) => id !== history[index - 1]?.id).length;
  const clearHint = () => {
    find('#ghost')?.remove();
    board.querySelector('.is-hinted')?.classList.remove('is-hinted');
  };
  const show = () => {
    clearHint();
    find('#undo').setAttribute('aria-disabled', String(!history.length || isSolved(pieces)));
    find('#hint').setAttribute('aria-disabled', String(isSolved(pieces)));
    pieces.forEach((piece) => {
      const element = elementOf(piece.id);
      place(element, piece.col * 100, piece.isOut ? -420 : piece.row * 100);
      element.classList.toggle('is-home', isHome(piece));
      element.classList.toggle('is-leaving', Boolean(piece.isOut));
      element.setAttribute('tabindex', piece.isOut ? '-1' : '0');
    });
    board.querySelectorAll('.badge').forEach((badge) => {
      const target = byId(badge.dataset.goal);
      const cellsOf = ({ row, col, length, axis }) => Array.from({ length }, (_, step) => (axis === 'h' ? row * SIZE + col + step : (row + step) * SIZE + col));
      const others = new Set(pieces.filter(({ id, isOut }) => id !== target.id && !isOut).flatMap(cellsOf));
      const isCovered = cellsOf({ ...target, row: target.goal[0], col: target.goal[1] }).every((cell) => others.has(cell));
      badge.classList.toggle('is-shown', isCovered);
    });
    const isOut = byId('ambulance').isOut;
    const isOpen = isOut || isExitOpen(pieces);
    board.classList.toggle('is-open', isOpen);
    if (isSolved(pieces)) say(`Tutto a posto! Hai fatto ${countMoves()} mosse.`, true);
    else if (isOut) say('Ambulanza partita! Adesso sistema gli altri.');
    else say(isOpen ? 'La sbarra è alzata: l’ambulanza può partire!' : rule);
  };
  const settle = (id, row, col) => {
    const piece = byId(id);
    if (piece.row !== row || piece.col !== col) {
      history.push({ id, pieces });
      pieces = putPiece(pieces, id, row, col);
      if (isSolved(pieces)) {
        recordWin(stats, { level: levelIndex, pieces, moves: countMoves(), best: levels[levelIndex].best, usedHint });
        announce();
      }
    }
    show();
  };
  const canMove = (id) => !isSolved(pieces) && !byId(id).isOut;
  show();
  return {
    hasMoves: () => history.length > 0,
    undo() {
      if (!history.length || isSolved(pieces)) return;
      pieces = history.pop().pieces;
      stats.undos += 1;
      show();
      announce();
    },
    hint() {
      const move = findHint(pieces);
      if (!move) return;
      if (!find('#ghost')) {
        stats.hints += 1;
        announce();
      }
      usedHint = true;
      clearHint();
      const piece = byId(move.id);
      const { kind, length, axis } = piece;
      const element = elementOf(move.id);
      element.classList.add('is-hinted');
      const [width, height] = axis === 'h' ? [length * 100, 100] : [100, length * 100];
      const box = `x="6" y="6" width="${width - 12}" height="${height - 12}" rx="24"`;
      const top = move.isOut ? -165 : move.row * 100;
      board.insertAdjacentHTML('beforeend', `<g id="ghost" aria-hidden="true" transform="translate(${move.col * 100} ${top})"><g class="copy">${drawPiece(kind, length, axis)}</g><rect class="edge" ${box}/><rect class="dash" ${box}/></g>`);
      const count = (cells, more, less) => (cells ? `${Math.abs(cells)} ${Math.abs(cells) === 1 ? 'casella' : 'caselle'} ${cells > 0 ? more : less}` : '');
      const way = move.isOut ? 'fuori dal parcheggio' : [count(move.row - piece.row, 'in giù', 'in su'), count(move.col - piece.col, 'a destra', 'a sinistra')].filter(Boolean).join(' e ');
      say(`${NAMES[kind]}: ${way}.`);
    },
    grab(id, point) {
      if (!canMove(id)) return null;
      const piece = byId(id);
      speak(piece);
      if (isSmall(piece)) {
        const cells = new Set(reachableCells(pieces, piece));
        let last = piece;
        return {
          move({ x, y }) {
            const row = Math.floor(y / 100);
            const col = Math.floor(x / 100);
            if (row < 0 || col < 0 || row >= SIZE || col >= SIZE || !cells.has(row * SIZE + col)) return;
            last = { row, col };
            place(elementOf(id), col * 100, row * 100);
          },
          drop: () => settle(id, last.row, last.col),
        };
      }
      const isAcross = piece.axis === 'h';
      const { min, max } = rangeOf(pieces, piece);
      const origin = isAcross ? piece.col : piece.row;
      let current = origin;
      return {
        move(now) {
          current = Math.min(max, Math.max(min, origin + (isAcross ? now.x - point.x : now.y - point.y) / 100));
          place(elementOf(id), (isAcross ? current : piece.col) * 100, (isAcross ? piece.row : current) * 100);
        },
        drop: () => (isAcross ? settle(id, piece.row, Math.round(current)) : settle(id, Math.round(current), piece.col)),
      };
    },
    step(id, [down, right]) {
      if (!canMove(id)) return;
      const piece = byId(id);
      const row = piece.row + down;
      const col = piece.col + right;
      if (isSmall(piece)) {
        if (row >= 0 && col >= 0 && row < SIZE && col < SIZE && reachableCells(pieces, piece).includes(row * SIZE + col)) settle(id, row, col);
        return;
      }
      const change = piece.axis === 'h' ? right : down;
      const { min, max } = rangeOf(pieces, piece);
      const target = (piece.axis === 'h' ? piece.col : piece.row) + change;
      if (change && target >= min && target <= max) settle(id, row, col);
    },
  };
}

function startMaze({ maze, rule }) {
  const cars = structuredClone(maze.cars);
  const keyOf = ([row, col]) => row * SIZE + col;
  const hedgeKeys = new Set(maze.hedges.map(keyOf));
  const isHome = (id) => keyOf(cars[id]) === keyOf(maze.places[id]);
  const isFree = (cell) => cell.every((value) => value >= 0 && value < SIZE) && !hedgeKeys.has(keyOf(cell))
    && !Object.values(cars).some((other) => keyOf(other) === keyOf(cell));
  board.classList.remove('is-open');
  board.innerHTML = drawGround(false)
    + Object.entries(maze.places).map(([letter, [row, col]]) => `<rect x="${col * 100 + 7}" y="${row * 100 + 7}" width="86" height="86" rx="10" fill="#4f5878" stroke="#fff" stroke-width="5"/><text x="${col * 100 + 50}" y="${row * 100 + 70}" font-size="56" text-anchor="middle" fill="#fff">${letter}</text>`).join('')
    + maze.hedges.map(([row, col]) => drawHedge(row, col)).join('')
    + Object.keys(cars).map((id) => wrapVehicle(id, `Auto ${id}`, 1, 'v', `${drawLetterCar(id, MAZE_PAINT[id])}<g class="check"><circle cx="82" cy="18" r="16" fill="#2e9e57" stroke="#23264d" stroke-width="4"/><path d="M74 18l6 6 10-11" fill="none" stroke="#fff" stroke-width="5"/></g>`)).join('');
  const show = () => {
    const ids = Object.keys(cars);
    ids.forEach((id) => {
      place(elementOf(id), cars[id][1] * 100, cars[id][0] * 100);
      elementOf(id).classList.toggle('is-home', isHome(id));
    });
    const isDone = ids.every(isHome);
    say(isDone ? 'Tutte al loro posto! Grazie dell’aiuto!' : rule, isDone);
  };
  const isReachable = (from, goal) => {
    const seen = new Set([keyOf(from)]);
    const queue = [from];
    for (const [row, col] of queue) {
      if (row === goal[0] && col === goal[1]) return true;
      Object.values(ARROWS).forEach(([down, right]) => {
        const next = [row + down, col + right];
        if (!isFree(next) || seen.has(keyOf(next))) return;
        seen.add(keyOf(next));
        queue.push(next);
      });
    }
    return false;
  };
  show();
  return {
    grab: (id) => ({
      move({ x, y }) {
        const goal = [Math.floor(y / 100), Math.floor(x / 100)];
        if (!isFree(goal) || !isReachable(cars[id], goal)) return;
        cars[id] = goal;
        show();
      },
      drop: show,
    }),
    step(id, [down, right]) {
      const goal = [cars[id][0] + down, cars[id][1] + right];
      if (!isFree(goal)) return;
      cars[id] = goal;
      show();
    },
  };
}

function start() {
  const example = EXAMPLES[0];
  find('#levels').innerHTML = (example.levels ?? []).map((_, index) => `<button type="button" aria-pressed="${index === levelIndex}">Livello ${index + 1}</button>`).join('');
  find('#levels').hidden = !example.levels;
  const begin = example.maze ? startMaze : example.levels[0].pieces ? startMix : startSliding;
  game = begin(example);
}

let drag = null;
board.addEventListener('pointerdown', (event) => {
  const vehicle = event.target.closest('.vehicle');
  if (!vehicle || drag) return;
  const actions = game.grab(vehicle.dataset.id, toBoard(event));
  if (!actions) return;
  find('#prize').hidden = true;
  drag = { ...actions, vehicle, pointerId: event.pointerId };
  vehicle.classList.add('is-held');
  board.setPointerCapture(event.pointerId);
});
board.addEventListener('pointermove', (event) => { if (drag?.pointerId === event.pointerId) drag.move(toBoard(event)); });
const release = (event) => {
  if (drag?.pointerId !== event.pointerId) return;
  const { vehicle, drop } = drag;
  drag = null;
  vehicle.classList.remove('is-held');
  drop();
};
board.addEventListener('pointerup', release);
board.addEventListener('pointercancel', release);
board.addEventListener('keydown', (event) => {
  const vehicle = event.target.closest('.vehicle');
  const direction = ARROWS[event.key];
  if (!vehicle || !direction || drag) return;
  event.preventDefault();
  game.step(vehicle.dataset.id, direction);
});

find('#levels').addEventListener('click', ({ target }) => {
  const index = [...find('#levels').children].indexOf(target);
  if (index < 0) return;
  levelIndex = index;
  find('#prize').hidden = true;
  start();
  find('#levels').children[index].focus();
});
const album = createAlbum(find('#album'), (name) => {
  fenceName = name;
  find('#ground').innerHTML = drawGround(true, FENCES[name]);
});
const showAlbum = (isShown) => {
  if (isShown) album.show(stats, lastWon);
  find('#album').hidden = !isShown;
  find('#game').classList.toggle('is-album', isShown);
  board.toggleAttribute('hidden', isShown);
  message.hidden = isShown;
  find('#prize').hidden = true;
  ['#levels', '#restart', '#undo', '#hint'].forEach((selector) => { find(selector).hidden = isShown; });
  find('#open-album').textContent = isShown ? 'Torna al gioco' : 'Album';
};
find('#open-album').addEventListener('click', () => showAlbum(find('#album').hidden));
find('#prize').addEventListener('click', () => { showAlbum(true); find('#open-album').focus(); });
find('#restart').addEventListener('click', () => {
  find('#prize').hidden = true;
  if (game.hasMoves()) {
    stats.restarts += 1;
    announce();
  }
  start();
});
find('#undo').addEventListener('click', () => { if (!drag) game.undo(); });
find('#hint').addEventListener('click', () => { if (!drag) game.hint(); });
start();
