import { isSmall, rangeOf, reachableCells } from '../rules.js';

/** Side of a cell in the units of the board drawing. */
export const CELL = 100;

/**
 * Follows a pointer holding a vehicle, in board units and without touching the page.
 * `move` gives the place where to show it, `drop` the cell where it stays; null if the vehicle cannot be moved.
 */
export function createDrag(attempt, id, point) {
  const piece = attempt.pieces.find((other) => other.id === id);
  if (!piece || piece.isOut || attempt.isSolved) return null;
  let place = { row: piece.row, col: piece.col };

  if (isSmall(piece)) {
    const cells = new Set(reachableCells(attempt.pieces, piece, attempt.size));
    return {
      move({ x, y }) {
        const row = Math.floor(y / CELL);
        const col = Math.floor(x / CELL);
        if (col >= 0 && col < attempt.size && cells.has(row * attempt.size + col)) place = { row, col };
        return place;
      },
      drop: () => place,
    };
  }

  const [line, direction] = piece.axis === 'h' ? ['col', 'x'] : ['row', 'y'];
  const { min, max } = rangeOf(attempt.pieces, piece, attempt.size);
  return {
    move(now) {
      const wanted = piece[line] + (now[direction] - point[direction]) / CELL;
      place = { ...place, [line]: Math.min(max, Math.max(min, wanted)) };
      return place;
    },
    drop: () => ({ ...place, [line]: Math.round(place[line]) }),
  };
}

/**
 * Listens to one pointer at a time: `grab(event)` gives the drag or null, `toPoint(event)` its board position.
 * Every other pointer is ignored until the first one is released or interrupted.
 */
export function createPointerFollower({ grab, toPoint, onMove, onDrop }) {
  let held = null;
  return {
    get isHolding() { return held !== null; },
    down(event) {
      if (held) return;
      const drag = grab(event);
      if (drag) held = { drag, pointerId: event.pointerId };
    },
    move(event) {
      if (held?.pointerId === event.pointerId) onMove(held.drag.move(toPoint(event)));
    },
    release(event) {
      if (held?.pointerId !== event.pointerId) return;
      const { drag } = held;
      held = null;
      onDrop(drag.drop());
    },
    cancel() { held = null; },
  };
}
