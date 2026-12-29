import { DEFAULT_SIZE, canMoveTo, isHome, isSolved, putPiece, readyToLeave } from './rules.js';

/** One try at a level: the current position, the slides made so far, undo and restart. */
export function createAttempt(level) {
  const size = level.size ?? DEFAULT_SIZE;
  let pieces = level.pieces;
  let history = [];
  let usedHint = false;
  let isHintMarked = false;

  const show = (next) => {
    pieces = next;
    isHintMarked = false;
  };

  return {
    size,
    get pieces() { return pieces; },
    get moves() { return history.filter(({ id }, index) => id !== history[index - 1]?.id).length; },
    get usedHint() { return usedHint; },
    get hasMoves() { return history.length > 0; },
    get isSolved() { return isSolved(pieces); },
    move(id, row, col) {
      if (isSolved(pieces) || !canMoveTo(pieces, id, row, col, size)) return null;
      const readyBefore = readyToLeave(pieces, size).map((piece) => piece.id);
      history.push({ id, pieces });
      show(putPiece(pieces, id, row, col));
      const moved = pieces.find((piece) => piece.id === id);
      return {
        hasLeft: Boolean(moved.isOut),
        isPlaced: Boolean(moved.goal) && isHome(moved),
        opened: readyToLeave(pieces, size).filter(({ id: readyId }) => !readyBefore.includes(readyId)).map(({ kind }) => kind),
        isSolved: isSolved(pieces),
      };
    },
    undo() {
      if (isSolved(pieces) || !history.length) return false;
      show(history.pop().pieces);
      return true;
    },
    restart() {
      const hadMoves = history.length > 0;
      history = [];
      usedHint = false;
      show(level.pieces);
      return hadMoves;
    },
    markHint() {
      if (isSolved(pieces) || isHintMarked) return false;
      isHintMarked = true;
      usedHint = true;
      return true;
    },
  };
}
