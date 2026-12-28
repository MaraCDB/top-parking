import { SIZE, isSmall } from './rules.js';

const OUT = SIZE * SIZE;
const AROUND = Array.from({ length: OUT }, (_, cell) => [
  cell - SIZE, cell + SIZE, cell % SIZE ? cell - 1 : -1, cell % SIZE < SIZE - 1 ? cell + 1 : -1,
].filter((next) => next >= 0 && next < OUT));

function describe(piece) {
  const { axis, length, kind, goal } = piece;
  const isAcross = axis === 'h';
  const step = isAcross ? 1 : SIZE;
  const small = isSmall(piece);
  const cells = Array.from({ length: OUT + 1 }, (_, cell) => cell);
  return {
    step,
    small,
    leaves: kind === 'ambulance',
    last: SIZE - length,
    placeOf: (cell) => (isAcross ? cell % SIZE : Math.floor(cell / SIZE)),
    masks: cells.map((cell) => {
      let mask = 0;
      if (cell < OUT) for (let index = 0; index < length; index += 1) mask |= 1 << (cell + index * step);
      return mask;
    }),
    digits: cells.map((cell) => {
      if (cell === OUT) return 0;
      if (small) return cell;
      return isAcross ? cell % SIZE : Math.floor(cell / SIZE);
    }),
    radix: small ? OUT : SIZE,
    goal: kind === 'ambulance' ? OUT : goal ? goal[0] * SIZE + goal[1] : -1,
  };
}

function forEachTarget({ step, small, leaves, last, placeOf, masks }, at, others, visit) {
  if (small) {
    let visited = others | (1 << at);
    const cells = [at];
    for (const cell of cells) {
      for (const next of AROUND[cell]) {
        if (visited & (1 << next)) continue;
        visited |= 1 << next;
        cells.push(next);
        visit(next);
      }
    }
    return;
  }
  const from = placeOf(at);
  for (const way of [-1, 1]) {
    for (let place = from + way, cell = at + way * step; place >= 0 && place <= last && !(masks[cell] & others); place += way, cell += way * step) {
      visit(leaves && place === 0 ? OUT : cell);
    }
  }
}

function searchShortest(pieces, limit) {
  const models = pieces.map(describe);
  let weight = 1;
  const weights = models.map(({ radix }) => {
    const own = weight;
    weight *= radix;
    return own;
  });
  const isDone = (state) => models.every(({ goal }, index) => goal < 0 || state[index] === goal);
  const start = pieces.map(({ row, col, isOut }) => (isOut ? OUT : row * SIZE + col));
  if (isDone(start)) return { moves: 0, first: null };
  const startKey = start.reduce((key, cell, index) => key + models[index].digits[cell] * weights[index], 0);
  const seen = new Set([startKey]);
  let layer = [{ state: start, key: startKey, first: null }];
  for (let moves = 1; layer.length; moves += 1) {
    const next = [];
    for (const { state, key, first } of layer) {
      const all = state.reduce((mask, cell, index) => mask | models[index].masks[cell], 0);
      let found = null;
      for (let index = 0; index < state.length && !found; index += 1) {
        const at = state[index];
        if (at === OUT) continue;
        const { digits, masks } = models[index];
        forEachTarget(models[index], at, all & ~masks[at], (cell) => {
          const nextKey = key + (digits[cell] - digits[at]) * weights[index];
          if (found || seen.has(nextKey)) return;
          seen.add(nextKey);
          const nextState = state.slice();
          nextState[index] = cell;
          const move = first ?? { index, cell };
          if (isDone(nextState)) found = { moves, first: move };
          next.push({ state: nextState, key: nextKey, first: move });
        });
      }
      if (found) return found;
      if (seen.size > limit) return null;
    }
    layer = next;
  }
  return null;
}

/** First move of a shortest solution as { id, row, col, isOut }, or null when the board is solved or has no solution. */
export function findHint(pieces) {
  const first = searchShortest(pieces, Infinity)?.first;
  if (!first) return null;
  const { id, col } = pieces[first.index];
  const isOut = first.cell === OUT;
  return { id, row: isOut ? 0 : Math.floor(first.cell / SIZE), col: isOut ? col : first.cell % SIZE, isOut };
}

/** Fewest moves that solve the board; null if it cannot be solved or takes more than `limit` positions to find out. */
export function countMoves(pieces, limit = Infinity) {
  return searchShortest(pieces, limit)?.moves ?? null;
}
