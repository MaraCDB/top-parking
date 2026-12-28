import { SIZE, EXIT_COLUMN, findRange } from './rules.js';

const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
export const isSmall = ({ length }) => length === 1;
const present = (pieces) => pieces.filter(({ isOut }) => !isOut);

export function reachableCells(pieces, piece) {
  const taken = new Set();
  for (const { id, row, col, length, axis } of present(pieces)) {
    if (id === piece.id) continue;
    for (let step = 0; step < length; step += 1) taken.add(axis === 'h' ? row * SIZE + col + step : (row + step) * SIZE + col);
  }
  const start = piece.row * SIZE + piece.col;
  const cells = [start];
  taken.add(start);
  for (const cell of cells) for (const [down, right] of STEPS) {
    const row = Math.floor(cell / SIZE) + down;
    const col = (cell % SIZE) + right;
    const next = row * SIZE + col;
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE || taken.has(next)) continue;
    taken.add(next);
    cells.push(next);
  }
  return cells;
}

export const rangeOf = (pieces, piece) => findRange([], present(pieces), piece);

export function putPiece(pieces, id, row, col) {
  return pieces.map((piece) => (piece.id === id ? { ...piece, row, col, isOut: piece.kind === 'ambulance' && row === 0 } : piece));
}

export const isExitOpen = (pieces) => present(pieces).some((piece) => piece.kind === 'ambulance' && piece.col === EXIT_COLUMN && rangeOf(pieces, piece).min === 0);
export const isHome = (piece) => piece.kind === 'ambulance' ? Boolean(piece.isOut) : Boolean(piece.goal) && piece.row === piece.goal[0] && piece.col === piece.goal[1];
export const isSolved = (pieces) => pieces.every((piece) => isHome(piece) || (piece.kind !== 'ambulance' && !piece.goal));

export function solveMix(start, limit = 60000) {
  const keyOf = (pieces) => pieces.map(({ row, col, isOut }) => (isOut ? 'z' : String.fromCharCode(65 + row * SIZE + col))).join('');
  const seen = new Set([keyOf(start)]);
  const queue = [{ pieces: start, last: null }];
  for (const state of queue) {
    if (isSolved(state.pieces)) {
      const path = [];
      for (let at = state; at.last; at = at.last) path.unshift(at.move);
      return path;
    }
    if (queue.length > limit) return null;
    for (const piece of present(state.pieces)) {
      let cells;
      if (isSmall(piece)) cells = reachableCells(state.pieces, piece).map((cell) => [Math.floor(cell / SIZE), cell % SIZE]);
      else {
        const { min, max } = rangeOf(state.pieces, piece);
        cells = Array.from({ length: max - min + 1 }, (_, step) => (piece.axis === 'h' ? [piece.row, min + step] : [min + step, piece.col]));
      }
      for (const [row, col] of cells) {
        const pieces = putPiece(state.pieces, piece.id, row, col);
        const key = keyOf(pieces);
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ pieces, last: state, move: { id: piece.id, row, col } });
      }
    }
  }
  return null;
}
