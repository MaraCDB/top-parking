import { DEFAULT_SIZE, isAtOwnExit, isSmall } from './rules.js';

const START_CAPACITY = 1 << 16;

/** Set of position keys with open addressing, much lighter than a Set for hundreds of thousands of positions. */
function createKeySet() {
  let capacity = START_CAPACITY;
  let slots = new Float64Array(capacity).fill(-1);
  let count = 0;
  const slotOf = (key) => {
    let slot = (Math.imul(key % 4294967291, 0x9e3779b1) >>> 7) & (capacity - 1);
    while (slots[slot] !== -1 && slots[slot] !== key) slot = (slot + 1) & (capacity - 1);
    return slot;
  };
  const grow = () => {
    const old = slots;
    capacity *= 2;
    slots = new Float64Array(capacity).fill(-1);
    old.forEach((key) => { if (key !== -1) slots[slotOf(key)] = key; });
  };
  return {
    get size() { return count; },
    add(key) {
      const slot = slotOf(key);
      if (slots[slot] === key) return false;
      slots[slot] = key;
      count += 1;
      if (count * 2 > capacity) grow();
      return true;
    },
  };
}

function modelsOf(pieces, size) {
  let weight = 1;
  return pieces.map((piece) => {
    const { axis, length, leaves, goal, row, col, isOut } = piece;
    const small = isSmall(piece);
    const isAcross = axis === 'h';
    const step = isAcross ? 1 : size;
    const radix = small ? size * size : size + 1 - length;
    const base = small ? 0 : isAcross ? row * size : col;
    const placeOf = (toRow, toCol) => (small ? toRow * size + toCol : isAcross ? toCol : toRow);
    const model = {
      small, length, step, radix, weight, leaves: isAtOwnExit(piece),
      cellAt: Array.from({ length: radix }, (_, place) => base + place * (small ? 1 : step)),
      start: isOut ? 0 : placeOf(row, col),
      goal: leaves ? (isAtOwnExit(piece) ? 0 : radix) : goal ? placeOf(...goal) : -1,
    };
    weight *= radix;
    return model;
  });
}

function searchShortest(pieces, size, limit) {
  const area = size * size;
  const models = modelsOf(pieces, size);
  const around = Array.from({ length: area }, (_, cell) => [
    cell - size, cell + size, cell % size ? cell - 1 : -1, cell % size < size - 1 ? cell + 1 : -1,
  ].filter((next) => next >= 0 && next < area));
  const wanted = models.filter(({ goal }) => goal >= 0);
  const isDone = (key) => wanted.every(({ weight, radix, goal }) => Math.floor(key / weight) % radix === goal);
  const startKey = models.reduce((key, { start, weight }) => key + start * weight, 0);
  if (isDone(startKey)) return { moves: 0, first: null };

  const seen = createKeySet();
  seen.add(startKey);
  const board = new Uint8Array(area);
  const places = new Uint8Array(models.length);
  const reached = new Uint8Array(area);
  const setCells = ({ length, step, cellAt, leaves }, place, value) => {
    if (leaves && place === 0) return;
    for (let part = 0; part < length; part += 1) board[cellAt[place] + part * step] = value;
  };

  let layer = [startKey];
  let firsts = [-1];
  for (let moves = 1; layer.length; moves += 1) {
    const nextLayer = [];
    const nextFirsts = [];
    let answer = null;
    const visit = (key, index, place, position) => {
      const next = key + (place - places[index]) * models[index].weight;
      if (answer !== null || !seen.add(next)) return;
      const first = firsts[position] < 0 ? index * area + place : firsts[position];
      nextLayer.push(next);
      nextFirsts.push(first);
      if (isDone(next)) answer = first;
    };
    for (let position = 0; position < layer.length; position += 1) {
      const key = layer[position];
      models.forEach((model, index) => {
        places[index] = Math.floor(key / model.weight) % model.radix;
        setCells(model, places[index], 1);
      });
      for (let index = 0; index < models.length; index += 1) {
        const model = models[index];
        const { small, length, step, radix, cellAt, leaves } = model;
        const at = places[index];
        if (leaves && at === 0) continue;
        setCells(model, at, 0);
        if (small) {
          const cells = [at];
          reached.fill(0);
          reached[at] = 1;
          for (const cell of cells) for (const next of around[cell]) {
            if (board[next] || reached[next]) continue;
            reached[next] = 1;
            cells.push(next);
            visit(key, index, next, position);
          }
        } else {
          for (let place = at - 1; place >= 0 && !board[cellAt[place]]; place -= 1) visit(key, index, place, position);
          for (let place = at + 1; place < radix && !board[cellAt[place] + (length - 1) * step]; place += 1) visit(key, index, place, position);
        }
        setCells(model, at, 1);
      }
      board.fill(0);
      if (answer !== null) {
        const index = Math.floor(answer / area);
        return { moves, first: { index, cell: models[index].cellAt[answer % area], isOut: models[index].leaves && answer % area === 0 } };
      }
      if (seen.size > limit) return null;
    }
    layer = nextLayer;
    firsts = nextFirsts;
  }
  return null;
}

/** First move of a shortest solution as { id, row, col, isOut }, or null when the board is solved or has no solution. */
export function findHint(pieces, size = DEFAULT_SIZE) {
  const first = searchShortest(pieces, size, Infinity)?.first;
  if (!first) return null;
  const { id, col } = pieces[first.index];
  return { id, row: first.isOut ? 0 : Math.floor(first.cell / size), col: first.isOut ? col : first.cell % size, isOut: first.isOut };
}

/** Fewest moves that solve the board; null if it cannot be solved or takes more than `limit` positions to find out. */
export function countMoves(pieces, size = DEFAULT_SIZE, limit = Infinity) {
  return searchShortest(pieces, size, limit)?.moves ?? null;
}
