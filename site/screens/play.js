import { drawBadge, drawBarrier, drawBubble, drawGoal, drawGround } from '../art/ground.js';
import { VOICES, drawCheck, drawPiece } from '../art/vehicles.js';
import { createAttempt } from '../attempt.js';
import { collectNew, recordWin } from '../awards.js';
import { LEVELS } from '../levels.js';
import { SIZE, cellsOf, isExitOpen, isHome, isSmall, isSolved } from '../rules.js';
import { CELL, createDrag, createPointerFollower } from './drag.js';
import { awardTexts, hintText, vehicleLabel, winText } from './play-texts.js';
import { createResultCard } from './result-card.js';

export { createDrag, hintText };

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const MOVEMENT_RULE = 'I mezzi lunghi scorrono, i piccoli vanno dappertutto.';
const LEFT_Y = -420;
const HINT_OUT_Y = -165;
const BUBBLE_TIME = 900;
const BUBBLE_WIDTH = 146;
const BUBBLE_MIN_X = 38;
const BUBBLE_MAX_X = SIZE * CELL - BUBBLE_MIN_X;

const isArrow = (key) => Object.hasOwn(ARROWS, key);

/** Moves a vehicle by one cell with an arrow key; null when it cannot go there. */
export function moveWithArrow(attempt, id, key) {
  const [down, right] = ARROWS[key];
  const { row, col } = attempt.pieces.find((piece) => piece.id === id);
  return attempt.move(id, row + down, col + right);
}

const sizeOf = ({ axis, length }) => (axis === 'h' ? [length * CELL, CELL] : [CELL, length * CELL]);

function drawVehicle(piece) {
  const { id, kind, length, axis } = piece;
  const [width, height] = sizeOf(piece);
  return `<g class="vehicle${isSmall(piece) ? ' is-small' : ''}" data-id="${id}" role="button"><rect class="focus" x="2" y="2" width="${width - 4}" height="${height - 4}" rx="24"/>${drawPiece(kind, length, axis)}${drawCheck()}<rect width="${width}" height="${height}" fill="transparent"/></g>`;
}

function drawHint(piece, move) {
  const [width, height] = sizeOf(piece);
  const box = `x="6" y="6" width="${width - 12}" height="${height - 12}" rx="24"`;
  const top = move.isOut ? HINT_OUT_Y : move.row * CELL;
  return `<g id="ghost" aria-hidden="true" transform="translate(${move.col * CELL} ${top})"><g class="copy">${drawPiece(piece.kind, piece.length, piece.axis)}</g><rect class="edge" ${box}/><rect class="dash" ${box}/></g>`;
}

function isGoalCovered(pieces, { id, goal: [row, col], ...piece }) {
  const others = new Set(pieces.filter((other) => other.id !== id).flatMap(cellsOf));
  return cellsOf({ ...piece, row, col }).every((cell) => others.has(cell));
}

const preventFling = (event) => event.preventDefault();

/**
 * The game board with its buttons, inside `root`.
 * `onEvent(name, detail)` tells what happens (pick, drop, home, barrier, leave, win, sticker); `onOpen(name)` asks for another screen.
 */
export function createPlayScreen({ root, store, hintFinder, onEvent, onOpen }) {
  const find = (selector) => root.querySelector(selector);
  const board = find('#board');
  const message = find('#message');
  const messageText = find('#message span');
  const prize = find('#prize');
  const hintButton = find('#hint');
  const undoButton = find('#undo');
  const behindResult = find('#behind-result');
  const resultLayer = find('#result');
  let levelIndex = 0;
  let attempt = null;
  let heldId = null;
  let isAsking = false;
  let bubbleTimer;
  let shownAwards = [];

  const elementOf = (id) => board.querySelector(`[data-id="${id}"]`);
  const pieceOf = (id) => attempt.pieces.find((piece) => piece.id === id);
  const showAt = (id, x, y) => { elementOf(id).style.transform = `translate(${x}px, ${y}px)`; };
  const showPiece = ({ id, row, col, isOut }) => showAt(id, col * CELL, isOut ? LEFT_Y : row * CELL);
  const toBoard = ({ clientX, clientY }) => new DOMPoint(clientX, clientY).matrixTransform(board.getScreenCTM().inverse());

  const say = (text) => {
    if (messageText.textContent !== text) messageText.textContent = text;
  };

  const card = createResultCard({
    show() {
      find('#result-text').textContent = winText(attempt.moves, levelIndex === LEVELS.length - 1);
      find('#result-text').after(prize);
      behindResult.inert = true;
      resultLayer.hidden = false;
      find('#next').focus({ preventScroll: true });
    },
    hide() {
      find('#news').append(prize);
      behindResult.inert = false;
      resultLayer.hidden = true;
    },
    isMotionReduced: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  const showAsking = (isOn) => {
    isAsking = isOn;
    hintButton.textContent = isOn ? 'Cerco…' : 'Aiuto';
    hintButton.setAttribute('aria-busy', String(isOn));
  };

  const cancelHint = () => {
    if (!isAsking) return;
    showAsking(false);
    hintFinder.cancel();
  };

  const clearHint = () => {
    cancelHint();
    find('#ghost')?.remove();
    find('.is-hinted')?.classList.remove('is-hinted');
  };

  const hideBubble = () => {
    clearTimeout(bubbleTimer);
    find('#bubble')?.classList.remove('is-shown');
  };

  const showBubble = (piece) => {
    const bubble = find('#bubble');
    const text = bubble.querySelector('text');
    const middle = piece.col * CELL + sizeOf(piece)[0] / 2;
    bubble.setAttribute('transform', `translate(${Math.min(BUBBLE_MAX_X, Math.max(BUBBLE_MIN_X, middle))} ${piece.row * CELL + 4})`);
    text.removeAttribute('textLength');
    text.textContent = VOICES[piece.kind];
    text.setAttribute('textLength', Math.min(text.getBBox().width, BUBBLE_WIDTH));
    bubble.classList.add('is-shown');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, BUBBLE_TIME);
  };

  const describeTurn = (isOpen) => {
    if (attempt.isSolved) return '';
    if (isHome(pieceOf('ambulance'))) return 'Ambulanza partita! Adesso sistema gli altri.';
    return isOpen ? 'La sbarra è alzata: l’ambulanza può partire!' : message.dataset.rule;
  };

  const update = () => {
    clearHint();
    const { pieces } = attempt;
    const hasFinished = isSolved(pieces);
    pieces.forEach((piece) => {
      const element = elementOf(piece.id);
      showPiece(piece);
      element.classList.toggle('is-home', isHome(piece));
      element.classList.toggle('is-leaving', Boolean(piece.isOut));
      element.setAttribute('tabindex', piece.isOut ? '-1' : '0');
      element.setAttribute('aria-hidden', String(Boolean(piece.isOut)));
      element.setAttribute('aria-label', vehicleLabel(piece));
    });
    board.querySelectorAll('.badge').forEach((badge) => {
      badge.classList.toggle('is-shown', isGoalCovered(pieces, pieceOf(badge.dataset.goal)));
    });
    const isOpen = isExitOpen(pieces);
    board.classList.toggle('is-open', isOpen || isHome(pieceOf('ambulance')));
    say(describeTurn(isOpen));
    undoButton.setAttribute('aria-disabled', String(hasFinished || !attempt.hasMoves));
    hintButton.setAttribute('aria-disabled', String(hasFinished));
  };

  const render = () => {
    const { pieces } = attempt;
    const withGoal = pieces.filter(({ goal }) => goal);
    hideBubble();
    board.innerHTML = `<g id="ground">${drawGround(store.get().fence)}</g>${withGoal.map(drawGoal).join('')}${pieces.map(drawVehicle).join('')}${withGoal.map(drawBadge).join('')}${drawBarrier()}${drawBubble()}`;
    update();
  };

  const announce = (awards) => {
    if (!awards.length) return;
    shownAwards = [...shownAwards, ...awards];
    const { heading, titles, fence } = awardTexts(store.get(), shownAwards);
    prize.innerHTML = `${heading}<b>${titles}</b>${fence}`;
    prize.hidden = false;
    onEvent('sticker', { ids: awards.map(({ id }) => id) });
  };

  const dismissAwards = () => {
    shownAwards = [];
    prize.replaceChildren();
    prize.hidden = true;
  };

  const save = (changed) => {
    const { state, awards } = collectNew(changed);
    store.set(state);
    announce(awards);
  };

  const countUse = (counter) => save({ ...store.get(), [counter]: store.get()[counter] + 1 });

  const finishLevel = () => {
    onEvent('win', { moves: attempt.moves });
    save(recordWin(store.get(), { level: LEVELS[levelIndex], moves: attempt.moves, usedHint: attempt.usedHint }));
    card.openAfterMove();
  };

  const showMove = (id, result) => {
    update();
    const { kind } = pieceOf(id);
    onEvent('drop', { kind });
    if (result.isPlaced) onEvent('home', { kind });
    if (result.hasOpened) onEvent('barrier', { kind });
    if (result.hasLeft) onEvent('leave', { kind });
    if (result.isSolved) finishLevel();
  };

  const letGo = () => {
    elementOf(heldId).classList.remove('is-held');
    heldId = null;
  };

  const pointer = createPointerFollower({
    grab(event) {
      const id = event.button === 0 && event.target.closest('.vehicle')?.dataset.id;
      const drag = id ? createDrag(attempt, id, toBoard(event)) : null;
      if (!drag) return null;
      cancelHint();
      dismissAwards();
      heldId = id;
      elementOf(id).classList.add('is-held');
      board.setPointerCapture(event.pointerId);
      showBubble(pieceOf(id));
      onEvent('pick', { kind: pieceOf(id).kind });
      return drag;
    },
    toPoint: toBoard,
    onMove: ({ row, col }) => showAt(heldId, col * CELL, row * CELL),
    onDrop({ row, col }) {
      const id = heldId;
      letGo();
      const result = attempt.move(id, row, col);
      if (result) {
        showMove(id, result);
        return;
      }
      showPiece(pieceOf(id));
      onEvent('drop', { kind: pieceOf(id).kind });
    },
  });

  const askHint = async () => {
    if (pointer.isHolding || isAsking || attempt.isSolved) return;
    showAsking(true);
    const move = await hintFinder.ask(attempt.pieces);
    if (move === undefined) return;
    clearHint();
    if (!move) return;
    const piece = pieceOf(move.id);
    elementOf(move.id).classList.add('is-hinted');
    board.insertAdjacentHTML('beforeend', drawHint(piece, move));
    say(hintText(piece, move));
    if (attempt.markHint()) countUse('hints');
  };

  const undo = () => {
    if (pointer.isHolding || !attempt.undo()) return;
    update();
    countUse('undos');
  };

  const focusBoard = () => find('.vehicle[tabindex="0"]')?.focus({ preventScroll: true });

  const restart = () => {
    if (pointer.isHolding) return;
    const wasSolved = attempt.isSolved;
    const hadMoves = attempt.restart();
    card.close();
    render();
    if (wasSolved) {
      dismissAwards();
      focusBoard();
    }
    if (hadMoves) countUse('restarts');
  };

  const start = (index) => {
    levelIndex = index;
    const level = LEVELS[index];
    attempt = createAttempt(level);
    card.close();
    dismissAwards();
    message.dataset.rule = `${level.goal} ${MOVEMENT_RULE}`;
    board.setAttribute('aria-label', `Parcheggio, livello ${index + 1}`);
    render();
    focusBoard();
  };

  const openNext = () => {
    if (levelIndex + 1 < LEVELS.length) start(levelIndex + 1);
    else onOpen('levels');
  };

  board.addEventListener('touchstart', preventFling, { passive: false });
  board.addEventListener('pointerdown', pointer.down);
  board.addEventListener('pointermove', pointer.move);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => board.addEventListener(name, pointer.release));
  board.addEventListener('keydown', (event) => {
    const id = event.target.closest('.vehicle')?.dataset.id;
    if (!id || !isArrow(event.key)) return;
    event.preventDefault();
    if (pointer.isHolding) return;
    const result = moveWithArrow(attempt, id, event.key);
    if (!result) return;
    dismissAwards();
    showMove(id, result);
  });
  undoButton.addEventListener('click', undo);
  hintButton.addEventListener('click', askHint);
  ['#restart', '#restart-finished'].forEach((selector) => find(selector).addEventListener('click', restart));
  find('#next').addEventListener('click', openNext);
  find('#go-home').addEventListener('click', () => onOpen('home'));
  find('#open-levels').addEventListener('click', () => onOpen('levels'));
  find('#open-album').addEventListener('click', () => onOpen('album'));

  return {
    /** Opens a level from its beginning. */
    start,
    /** Shows again the attempt left with `stop`, as it was. */
    resume() {
      render();
      if (attempt.isSolved) card.open();
      else focusBoard();
    },
    /** Lets go of the held vehicle, without moving it, and forgets the hint being searched and the result card. */
    stop() {
      card.close();
      if (pointer.isHolding) {
        pointer.cancel();
        letGo();
      }
      cancelHint();
      hideBubble();
    },
  };
}
