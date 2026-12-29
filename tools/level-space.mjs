import { EXIT, VEHICLES, createPiece } from '../site/rules.js';

const CAPACITY = 1 << 22;
const HALF = 18;
const MOST_MOVES = 254;

/** Most positions a layout may have to be explored. */
export const STATES_LIMIT = 1_500_000;

const keysA = new Int32Array(CAPACITY);
const keysB = new Int32Array(CAPACITY);
const marks = new Uint8Array(CAPACITY);
const queue = new Uint32Array(STATES_LIMIT + 5000);
const reached = new Int32Array(36);
let used = 0;

const maskOf = (cells) => cells.reduce(([low, high], cell) => (cell < HALF ? [low | (1 << cell), high] : [low, high | (1 << (cell - HALF))]), [0, 0]);
const nearOf = (size) => Array.from({ length: size * size }, (_, cell) => [
  cell - size, cell + size, cell % size ? cell - 1 : -1, cell % size < size - 1 ? cell + 1 : -1,
].filter((next) => next >= 0 && next < size * size));
const near = { 5: nearOf(5), 6: nearOf(6) };

function modelsOf(layout, size) {
  let word = 0;
  let shift = 0;
  return layout.map(({ kind, axis, line, goal = -1, leaves }) => {
    const { length } = VEHICLES[kind];
    const small = length === 1;
    const bits = small ? 6 : 3;
    if (shift + bits > 30) {
      word += 1;
      shift = 0;
    }
    if (word > 1) throw new Error('Too many vehicles for one position key');
    const step = axis === 'h' ? 1 : size;
    const radix = small ? size * size : size + 1 - length;
    const base = small ? 0 : axis === 'h' ? line * size : line;
    const masks = Array.from({ length: radix }, (_, place) => (leaves && place === 0 ? [0, 0]
      : maskOf(Array.from({ length }, (_, part) => base + place * (small ? 1 : step) + part * step))));
    const lane = small ? [] : Array.from({ length: size }, (_, place) => maskOf([base + place * step]));
    const model = {
      kind, length, small, radix, word, shift, leaves, goal, field: (1 << bits) - 1,
      low: Int32Array.from(masks, ([low]) => low),
      high: Int32Array.from(masks, ([, high]) => high),
      laneLow: Int32Array.from(lane, ([low]) => low),
      laneHigh: Int32Array.from(lane, ([, high]) => high),
    };
    shift += bits;
    return model;
  });
}

function slotOf(a, b) {
  let hash = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 15), 0xc2b2ae35);
  let slot = (hash ^ (hash >>> 13)) & (CAPACITY - 1);
  while (marks[slot] && (keysA[slot] !== a || keysB[slot] !== b)) slot = (slot + 1) & (CAPACITY - 1);
  return slot;
}

function visitSmall(place, low, high, size, visit) {
  let seenLow = low | (place < HALF ? 1 << place : 0);
  let seenHigh = high | (place < HALF ? 0 : 1 << (place - HALF));
  let count = 1;
  reached[0] = place;
  for (let head = 0; head < count; head += 1) {
    for (const next of near[size][reached[head]]) {
      const isLow = next < HALF;
      const bit = 1 << (isLow ? next : next - HALF);
      if ((isLow ? seenLow : seenHigh) & bit) continue;
      if (isLow) seenLow |= bit;
      else seenHigh |= bit;
      reached[count] = next;
      count += 1;
    }
  }
  for (let index = 1; index < count; index += 1) visit(reached[index]);
}

function visitMoves(model, place, low, high, size, isBackwards, visit) {
  const { small, length, radix, leaves, laneLow, laneHigh } = model;
  if (small) {
    visitSmall(place, low, high, size, visit);
    return;
  }
  const isTaken = (at) => (laneLow[at] & low) | (laneHigh[at] & high);
  if (leaves && place === 0) {
    if (!isBackwards) return;
    for (let part = 0; part < length; part += 1) if (isTaken(part)) return;
  }
  const first = leaves && isBackwards ? 1 : 0;
  for (let next = place - 1; next >= first && !isTaken(next); next -= 1) visit(next);
  for (let next = place + 1; next < radix && !isTaken(next + length - 1); next += 1) visit(next);
}

function takenBy(models, places) {
  let low = 0;
  let high = 0;
  for (let index = 0; index < models.length; index += 1) {
    low |= models[index].low[places[index]];
    high |= models[index].high[places[index]];
  }
  return [low, high];
}

function pack(models, places) {
  const words = [0, 0];
  models.forEach(({ word, shift }, index) => { words[word] |= places[index] << shift; });
  return words;
}

function unpackInto(models, slot, places) {
  models.forEach(({ word, shift, field }, index) => { places[index] = ((word ? keysB : keysA)[slot] >> shift) & field; });
  return places;
}

function add(a, b, mark) {
  const slot = slotOf(a, b);
  if (marks[slot]) return;
  keysA[slot] = a;
  keysB[slot] = b;
  marks[slot] = mark;
  queue[used] = slot;
  used += 1;
}

function addSolved(models, limit) {
  const order = models.map((_, index) => index)
    .sort((one, other) => (models[other].goal >= 0) - (models[one].goal >= 0) || models[other].length - models[one].length);
  const places = new Array(models.length).fill(0);
  const placeNext = (step, low, high) => {
    if (used > limit) return;
    if (step === order.length) {
      add(...pack(models, places), 1);
      return;
    }
    const index = order[step];
    const model = models[index];
    const first = model.leaves ? 0 : Math.max(0, model.goal);
    const last = model.leaves || model.goal >= 0 ? first : model.radix - 1;
    for (let at = first; at <= last; at += 1) {
      if ((model.low[at] & low) | (model.high[at] & high)) continue;
      places[index] = at;
      placeNext(step + 1, low | model.low[at], high | model.high[at]);
    }
  };
  placeNext(0, 0, 0);
}

/**
 * Walks back from every solved position of a layout and gives each position its fewest moves; null above `limit` positions.
 * A layout is a list of { kind, axis, line, goal, leaves }. The answer is valid until the next call.
 */
export function explore(layout, size, limit = STATES_LIMIT) {
  for (let index = 0; index < used; index += 1) marks[queue[index]] = 0;
  used = 0;
  const models = modelsOf(layout, size);
  addSolved(models, limit);
  const places = new Array(models.length).fill(0);
  for (let head = 0; head < used; head += 1) {
    const slot = queue[head];
    if (used > limit || marks[slot] > MOST_MOVES) return null;
    unpackInto(models, slot, places);
    const [low, high] = takenBy(models, places);
    for (let index = 0; index < models.length; index += 1) {
      const model = models[index];
      const { word, shift } = model;
      const place = places[index];
      visitMoves(model, place, low ^ model.low[place], high ^ model.high[place], size, true, (to) => {
        const change = (to ^ place) << shift;
        add(word ? keysA[slot] : keysA[slot] ^ change, word ? keysB[slot] ^ change : keysB[slot], marks[slot] + 1);
      });
    }
  }
  return {
    models, size, count: used,
    placesAt: (index) => unpackInto(models, queue[index], new Array(models.length)),
    movesAt: (index) => marks[queue[index]] - 1,
    movesFrom: (at) => marks[slotOf(...pack(models, at))] - 1,
  };
}

/** Every move of a position, as { index, to }. */
export function movesOf({ models, size }, places) {
  const [low, high] = takenBy(models, places);
  const moves = [];
  models.forEach((model, index) => {
    const place = places[index];
    visitMoves(model, place, low ^ model.low[place], high ^ model.high[place], size, false, (to) => moves.push({ index, to }));
  });
  return moves;
}

/** Layout and places of the pieces of a level. */
export function layoutOf(pieces, size) {
  const placeOf = ({ length, axis }, row, col) => (length === 1 ? row * size + col : axis === 'h' ? col : row);
  return {
    layout: pieces.map((piece) => {
      const { kind, axis, row, col, length, goal, leaves } = piece;
      return { kind, axis, line: length === 1 ? 0 : axis === 'h' ? row : col, leaves: Boolean(leaves), ...(goal && { goal: placeOf(piece, ...goal) }) };
    }),
    places: pieces.map((piece) => placeOf(piece, piece.row, piece.col)),
  };
}

/** Pieces of a level from a layout and its places. */
export function piecesOf(layout, places, size) {
  const cellOf = ({ kind, axis, line }, place) => (VEHICLES[kind].length === 1 ? [Math.floor(place / size), place % size] : axis === 'h' ? [line, place] : [place, line]);
  return layout.map((piece, index) => {
    const goal = piece.leaves ? EXIT : piece.goal === undefined ? undefined : cellOf(piece, piece.goal);
    return createPiece(piece.kind, piece.axis, ...cellOf(piece, places[index]), goal);
  });
}
