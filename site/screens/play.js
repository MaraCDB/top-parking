import { drawBadge, drawBarrier, drawBubble, drawGoal, drawGround, viewOf } from '../art/ground.js';
import { drawSticker } from '../art/stickers.js';
import { drawCheck, drawPiece } from '../art/vehicles.js';
import { createAttempt } from '../attempt.js';
import { collectNew, recordWin } from '../awards.js';
import { LEVELS } from '../levels.js';
import { cellsOf, isHome, isSmall, isSolved, readyToLeave } from '../rules.js';
import { createAnnouncer } from './announcer.js';
import { CELL, createDrag, createPointerFollower } from './drag.js';
import { createPlayBackground } from './play-background.js';
import { announcementsOf, exitText, exitsOf, hintText, levelText, numberedText, vehicleLabel, voiceOf, winText } from './play-texts.js';
import { createResultCard } from './result-card.js';

export { createDrag, hintText };

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const LEFT_GAP = 60;
const HINT_OUT_Y = -165;
const BUBBLE_TIME = 900;
const BUBBLE_WIDTH = 146;
const BUBBLE_MIN_X = 38;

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

function isGoalCovered({ pieces, size }, { id, goal: [row, col], ...piece }) {
  const others = new Set(pieces.filter((other) => other.id !== id).flatMap((other) => cellsOf(other, size)));
  return cellsOf({ ...piece, row, col }, size).every((cell) => others.has(cell));
}

const drawPrize = ({ id, page, heading, title, fence }) => `<button type="button" class="prize" data-award="${id}" data-page="${page}">${drawSticker(id)}<span>${heading}<b>${title}</b>${fence}</span></button>`;

const preventFling = (event) => event.preventDefault();

/**
 * The game board with its buttons, inside `root`.
 * `onEvent(name, detail)` tells what happens (pick, home, barrier, leave, win, sticker), with the `kind` of the vehicle, for `barrier` the one that can now leave; `onOpen(name, page)` asks for another screen, the album at a given page. `isMotionReduced` tells whether to skip the wait for the last vehicle.
 */
export function createPlayScreen({ root, store, hintFinder, isMotionReduced, onEvent, onOpen }) {
  const find = (selector) => root.querySelector(selector);
  const board = find('#board');
  const message = find('#message');
  const messageText = find('#message span');
  const prizes = find('#prizes');
  const hintButton = find('#hint');
  const undoButton = find('#undo');
  const behindResult = find('#behind-result');
  const resultLayer = find('#result');
  const background = createPlayBackground(root);
  let levelIndex = 0;
  let attempt = null;
  let heldId = null;
  let isAsking = false;
  let isWaitingForNewPress = false;
  let bubbleTimer;

  const elementOf = (id) => board.querySelector(`[data-id="${id}"]`);
  const pieceOf = (id) => attempt.pieces.find((piece) => piece.id === id);
  const showAt = (id, x, y) => { elementOf(id).style.transform = `translate(${x}px, ${y}px)`; };
  const showPiece = ({ id, row, col, length, isOut }) => showAt(id, col * CELL, isOut ? -length * CELL - LEFT_GAP : row * CELL);
  const toBoard = ({ clientX, clientY }) => new DOMPoint(clientX, clientY).matrixTransform(board.getScreenCTM().inverse());

  const say = (sentence) => {
    const text = numberedText(levelIndex, sentence);
    if (messageText.textContent !== text) messageText.textContent = text;
  };

  const card = createResultCard({
    show() {
      const { id, best } = LEVELS[levelIndex];
      find('#result-text').textContent = winText({ moves: attempt.moves, best, isExact: store.get().levels[id].exact, isLast: levelIndex === LEVELS.length - 1 });
      announcer.showAll();
      find('#result-news').append(prizes);
      behindResult.inert = true;
      resultLayer.hidden = false;
      find('#next').focus({ preventScroll: true });
    },
    hide() {
      find('#news').append(prizes);
      behindResult.inert = false;
      resultLayer.hidden = true;
    },
    isMotionReduced,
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
    bubble.setAttribute('transform', `translate(${Math.min(attempt.size * CELL - BUBBLE_MIN_X, Math.max(BUBBLE_MIN_X, middle))} ${piece.row * CELL + 4})`);
    text.removeAttribute('textLength');
    text.textContent = voiceOf(piece, exitsOf(attempt.pieces));
    text.setAttribute('textLength', Math.min(text.getBBox().width, BUBBLE_WIDTH));
    bubble.classList.add('is-shown');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, BUBBLE_TIME);
  };

  const update = () => {
    clearHint();
    const { pieces, size } = attempt;
    const hasFinished = isSolved(pieces);
    const exits = exitsOf(pieces);
    const ready = readyToLeave(pieces, size);
    pieces.forEach((piece) => {
      const element = elementOf(piece.id);
      showPiece(piece);
      element.classList.toggle('is-home', isHome(piece));
      element.classList.toggle('is-leaving', Boolean(piece.isOut));
      element.setAttribute('tabindex', piece.isOut ? '-1' : '0');
      element.setAttribute('aria-hidden', String(Boolean(piece.isOut)));
      element.setAttribute('aria-label', vehicleLabel(piece, exits));
    });
    board.querySelectorAll('.badge').forEach((badge) => {
      badge.classList.toggle('is-shown', isGoalCovered(attempt, pieceOf(badge.dataset.goal)));
    });
    exits.map(pieceOf).forEach((piece) => {
      find(`[data-exit="${piece.kind}"]`).classList.toggle('is-open', ready.includes(piece) || isHome(piece));
    });
    say(hasFinished ? '' : exitText(pieces, ready, levelText(LEVELS, levelIndex)));
    undoButton.setAttribute('aria-disabled', String(hasFinished || !attempt.hasMoves));
    hintButton.setAttribute('aria-disabled', String(hasFinished));
  };

  const render = () => {
    const { pieces, size } = attempt;
    const exits = exitsOf(pieces);
    const withGoal = pieces.filter(({ goal }) => goal);
    hideBubble();
    board.innerHTML = `<g id="ground">${drawGround(store.get().fence, size, exits)}</g>${withGoal.map(drawGoal).join('')}${pieces.map(drawVehicle).join('')}${withGoal.map(drawBadge).join('')}${exits.map(drawBarrier).join('')}${drawBubble()}`;
    update();
  };

  const announcer = createAnnouncer({
    show(announcements) {
      const buttons = [...prizes.children];
      const hadFocus = prizes.contains(document.activeElement);
      const added = announcements.filter(({ id }) => buttons.every(({ dataset }) => dataset.award !== id));
      buttons.filter(({ dataset }) => announcements.every(({ id }) => id !== dataset.award)).forEach((button) => button.remove());
      prizes.insertAdjacentHTML('beforeend', added.map(drawPrize).join(''));
      if (hadFocus && !prizes.contains(document.activeElement)) prizes.firstElementChild?.focus({ preventScroll: true });
      if (added.length) onEvent('sticker');
    },
  });

  const save = (changed) => {
    const { state, awards } = collectNew(changed);
    store.set(state);
    announcer.add(announcementsOf(state, awards));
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
    if (result.isPlaced) onEvent('home', { kind });
    result.opened.forEach((leaving) => onEvent('barrier', { kind: leaving }));
    if (result.hasLeft) onEvent('leave', { kind });
    if (result.isSolved) {
      finishLevel();
      return;
    }
    const element = elementOf(id);
    if (result.hasLeft && element === document.activeElement && !element.classList.contains('is-carried')) {
      isWaitingForNewPress = true;
      focusBoard();
    }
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
      announcer.dismiss();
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
    },
  });

  const askHint = async () => {
    if (pointer.isHolding || isAsking || attempt.isSolved) return;
    showAsking(true);
    const move = await hintFinder.ask(attempt.pieces, attempt.size);
    if (move === undefined) return;
    clearHint();
    if (!move) return;
    const piece = pieceOf(move.id);
    elementOf(move.id).classList.add('is-hinted');
    board.insertAdjacentHTML('beforeend', drawHint(piece, move));
    say(hintText(piece, move, exitsOf(attempt.pieces)));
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
      announcer.dismiss();
      focusBoard();
    }
    if (hadMoves) countUse('restarts');
  };

  const start = (index) => {
    levelIndex = index;
    const level = LEVELS[index];
    attempt = createAttempt(level);
    card.close();
    announcer.dismiss();
    message.dataset.rule = numberedText(index, levelText(LEVELS, index));
    board.setAttribute('aria-label', `Parcheggio, livello ${index + 1}: muovi i mezzi con le frecce`);
    const view = viewOf(attempt.size);
    board.setAttribute('viewBox', Object.values(view).join(' '));
    board.style.setProperty('--ratio', view.width / view.height);
    render();
    background.fit();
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
    if (event.repeat && isWaitingForNewPress) return;
    isWaitingForNewPress = false;
    if (pointer.isHolding) return;
    const result = moveWithArrow(attempt, id, event.key);
    if (!result) return;
    announcer.dismiss();
    showMove(id, result);
  });
  board.addEventListener('take', ({ target }) => {
    if (!attempt.isSolved) onEvent('pick', { kind: pieceOf(target.dataset.id).kind });
  });
  undoButton.addEventListener('click', undo);
  hintButton.addEventListener('click', askHint);
  ['#restart', '#restart-finished'].forEach((selector) => find(selector).addEventListener('click', restart));
  find('#next').addEventListener('click', openNext);
  find('#go-home').addEventListener('click', () => onOpen('home'));
  find('#open-levels').addEventListener('click', () => onOpen('levels'));
  find('#open-album').addEventListener('click', () => onOpen('album'));
  prizes.addEventListener('click', ({ target }) => {
    const prize = target.closest('.prize');
    if (prize) onOpen('album', Number(prize.dataset.page));
  });

  const freeze = () => {
    announcer.pause();
    if (pointer.isHolding) {
      pointer.cancel();
      letGo();
    }
    cancelHint();
    hideBubble();
  };

  return {
    /** Opens a level from its beginning. */
    start,
    /** Index of the level with at least one move made and not finished yet; null when leaving would lose nothing. */
    get levelUnderway() { return attempt.hasMoves && !attempt.isSolved ? levelIndex : null; },
    /** Shows again the attempt left with `stop`, as it was. */
    resume() {
      render();
      announcer.resume();
      if (attempt.isSolved) card.open();
      else focusBoard();
    },
    /** Lets go of the held vehicle, without moving it, and forgets the hint being searched and the result card. */
    stop() {
      card.close();
      freeze();
    },
    /** Stops the waits of the screen without leaving it; a held vehicle goes back to where it was taken. */
    pause() {
      card.pause();
      if (heldId) showPiece(pieceOf(heldId));
      freeze();
    },
    /** Goes on after `pause`. */
    unpause() {
      announcer.resume();
      card.resume();
    },
  };
}
