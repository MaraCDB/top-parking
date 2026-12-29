export const SIZE = 5;
export const EXIT_COLUMN = 2;

const vehicle = (length, hasGoal = false) => ({ length, hasGoal });

/** The seventeen vehicles; `hasGoal` marks those with a place drawn on the ground (the ambulance leaves instead). */
export const VEHICLES = {
  ambulance: vehicle(2),
  bus: vehicle(3, true),
  fire: vehicle(3, true),
  gelato: vehicle(2, true),
  bike: vehicle(1, true),
  scooter: vehicle(1, true),
  cart: vehicle(1, true),
  cow: vehicle(1, true),
  car: vehicle(2),
  teacher: vehicle(2),
  taxi: vehicle(2),
  tub: vehicle(2),
  sofa: vehicle(2),
  dino: vehicle(2),
  hotdog: vehicle(3),
  banana: vehicle(3),
  penguin: vehicle(1),
};

const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isInside = (row, col) => row >= 0 && col >= 0 && row < SIZE && col < SIZE;

/** Builds a piece of the given kind; its id is the kind, since a level has at most one of each. */
export function createPiece(kind, axis, row, col, goal) {
  return { id: kind, kind, length: VEHICLES[kind].length, axis, row, col, ...(goal && { goal }) };
}

/** Cell numbers (row * SIZE + col) covered by a piece; none once it has left the board. */
export function cellsOf({ row, col, length, axis, isOut }) {
  if (isOut) return [];
  const step = axis === 'h' ? 1 : SIZE;
  return Array.from({ length }, (_, index) => row * SIZE + col + index * step);
}

export const isSmall = ({ length }) => length === 1;

const takenBy = (pieces, exceptId) => new Set(pieces.filter(({ id }) => id !== exceptId).flatMap(cellsOf));

/** Cells a one-cell piece can get to through free neighbouring cells, its own included. */
export function reachableCells(pieces, piece) {
  const taken = takenBy(pieces, piece.id);
  const start = piece.row * SIZE + piece.col;
  const cells = [start];
  taken.add(start);
  for (const cell of cells) {
    for (const [down, right] of STEPS) {
      const row = Math.floor(cell / SIZE) + down;
      const col = (cell % SIZE) + right;
      const next = row * SIZE + col;
      if (!isInside(row, col) || taken.has(next)) continue;
      taken.add(next);
      cells.push(next);
    }
  }
  return cells;
}

/** First and last position a long piece can slide to along its axis. */
export function rangeOf(pieces, piece) {
  const taken = takenBy(pieces, piece.id);
  const isAcross = piece.axis === 'h';
  const isFree = (place) => place >= 0 && place < SIZE
    && !taken.has(isAcross ? piece.row * SIZE + place : place * SIZE + piece.col);
  let min = isAcross ? piece.col : piece.row;
  let max = min;
  while (isFree(min - 1)) min -= 1;
  while (isFree(max + piece.length)) max += 1;
  return { min, max };
}

/** Whether the piece can go from where it is to another position in one move. */
export function canMoveTo(pieces, id, row, col) {
  const piece = pieces.find((other) => other.id === id);
  if (!piece || piece.isOut || !isInside(row, col) || (row === piece.row && col === piece.col)) return false;
  if (isSmall(piece)) return reachableCells(pieces, piece).includes(row * SIZE + col);
  const isAcross = piece.axis === 'h';
  if (isAcross ? row !== piece.row : col !== piece.col) return false;
  const { min, max } = rangeOf(pieces, piece);
  const place = isAcross ? col : row;
  return place >= min && place <= max;
}

/** Returns the pieces with one of them placed elsewhere; an ambulance reaching the top row leaves the board. */
export function putPiece(pieces, id, row, col) {
  return pieces.map((piece) => {
    if (piece.id !== id) return piece;
    const moved = { ...piece, row, col };
    return piece.kind === 'ambulance' && row === 0 ? { ...moved, isOut: true } : moved;
  });
}

export const isExitOpen = (pieces) => pieces.some((piece) => piece.kind === 'ambulance' && !piece.isOut
  && piece.col === EXIT_COLUMN && rangeOf(pieces, piece).min === 0);

/** Whether a piece has done what the level asks of it. */
export const isHome = (piece) => (piece.kind === 'ambulance'
  ? Boolean(piece.isOut)
  : Boolean(piece.goal) && piece.row === piece.goal[0] && piece.col === piece.goal[1]);

export const isSolved = (pieces) => pieces.every((piece) => isHome(piece) || (piece.kind !== 'ambulance' && !piece.goal));
