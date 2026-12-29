/** Side of the board, in cells, when a level does not say otherwise. */
export const DEFAULT_SIZE = 5;

/** Column of the exit of each vehicle that can leave; every exit is on the top edge. */
export const EXIT_COLUMNS = { ambulance: 2, fire: 4 };

/** Goal of a vehicle that has to leave through its own exit. */
export const EXIT = 'exit';

const vehicle = (length, hasGoal = false) => ({ length, hasGoal });

/**
 * The seventeen vehicles, plus a second plain car that counts as the first one (`countsAs`).
 * `hasGoal` marks those with a place drawn on the ground (the ambulance leaves instead).
 */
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
  carGreen: { ...vehicle(2), countsAs: 'car' },
  teacher: vehicle(2),
  taxi: vehicle(2),
  tub: vehicle(2),
  sofa: vehicle(2),
  dino: vehicle(2),
  hotdog: vehicle(3),
  banana: vehicle(3),
  penguin: vehicle(1),
};

/** Kinds counted in the album, without the plain car that counts as another. */
export const COUNTED_KINDS = Object.keys(VEHICLES).filter((kind) => !VEHICLES[kind].countsAs);

const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isInside = (row, col, size) => row >= 0 && col >= 0 && row < size && col < size;

/** Builds a piece of the given kind, with a goal cell or `EXIT`; its id is the kind, since a level has at most one of each. */
export function createPiece(kind, axis, row, col, goal) {
  const leaves = kind === 'ambulance' || goal === EXIT;
  return { id: kind, kind, length: VEHICLES[kind].length, axis, row, col, ...(leaves ? { leaves } : goal && { goal }) };
}

/** Cell numbers (row * size + col) covered by a piece; none once it has left the board. */
export function cellsOf({ row, col, length, axis, isOut }, size = DEFAULT_SIZE) {
  if (isOut) return [];
  const step = axis === 'h' ? 1 : size;
  return Array.from({ length }, (_, index) => row * size + col + index * step);
}

export const isSmall = ({ length }) => length === 1;

const takenBy = (pieces, exceptId, size) => new Set(pieces.filter(({ id }) => id !== exceptId).flatMap((piece) => cellsOf(piece, size)));

/** Cells a one-cell piece can get to through free neighbouring cells, its own included. */
export function reachableCells(pieces, piece, size = DEFAULT_SIZE) {
  const taken = takenBy(pieces, piece.id, size);
  const start = piece.row * size + piece.col;
  const cells = [start];
  taken.add(start);
  for (const cell of cells) {
    for (const [down, right] of STEPS) {
      const row = Math.floor(cell / size) + down;
      const col = (cell % size) + right;
      const next = row * size + col;
      if (!isInside(row, col, size) || taken.has(next)) continue;
      taken.add(next);
      cells.push(next);
    }
  }
  return cells;
}

/** First and last position a long piece can slide to along its axis. */
export function rangeOf(pieces, piece, size = DEFAULT_SIZE) {
  const taken = takenBy(pieces, piece.id, size);
  const isAcross = piece.axis === 'h';
  const isFree = (place) => place >= 0 && place < size
    && !taken.has(isAcross ? piece.row * size + place : place * size + piece.col);
  let min = isAcross ? piece.col : piece.row;
  let max = min;
  while (isFree(min - 1)) min -= 1;
  while (isFree(max + piece.length)) max += 1;
  return { min, max };
}

/** Whether the piece can go from where it is to another position in one move. */
export function canMoveTo(pieces, id, row, col, size = DEFAULT_SIZE) {
  const piece = pieces.find((other) => other.id === id);
  if (!piece || piece.isOut || !isInside(row, col, size) || (row === piece.row && col === piece.col)) return false;
  if (isSmall(piece)) return reachableCells(pieces, piece, size).includes(row * size + col);
  const isAcross = piece.axis === 'h';
  if (isAcross ? row !== piece.row : col !== piece.col) return false;
  const { min, max } = rangeOf(pieces, piece, size);
  const place = isAcross ? col : row;
  return place >= min && place <= max;
}

/** Whether the piece has to leave and stands in the column of its own exit; any other exit is a wall for it. */
export const isAtOwnExit = ({ kind, leaves, axis, col }) => Boolean(leaves) && axis === 'v' && EXIT_COLUMNS[kind] === col;

/** Returns the pieces with one of them placed elsewhere; it leaves the board when it reaches the top row at its own exit. */
export function putPiece(pieces, id, row, col) {
  return pieces.map((piece) => {
    if (piece.id !== id) return piece;
    const moved = { ...piece, row, col };
    return isAtOwnExit(moved) && row === 0 ? { ...moved, isOut: true } : moved;
  });
}

/** Pieces that can leave right now, with nothing between them and their exit. */
export const readyToLeave = (pieces, size = DEFAULT_SIZE) => pieces.filter((piece) => !piece.isOut && isAtOwnExit(piece)
  && rangeOf(pieces, piece, size).min === 0);

/** Whether a piece has done what the level asks of it. */
export const isHome = (piece) => (piece.leaves
  ? Boolean(piece.isOut)
  : Boolean(piece.goal) && piece.row === piece.goal[0] && piece.col === piece.goal[1]);

export const isSolved = (pieces) => pieces.every((piece) => isHome(piece) || (!piece.leaves && !piece.goal));
