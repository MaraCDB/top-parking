import { EXAMPLES } from './boards.js';
import { findHint } from './hint.js';
import { putPiece, isSolved, isSmall, reachableCells, rangeOf } from './mix-rules.js';
let seed = 7;
const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const follow = (start) => {
  let pieces = start; let moves = 0; let slowest = 0;
  while (!isSolved(pieces)) {
    const before = performance.now();
    const hint = findHint(pieces);
    slowest = Math.max(slowest, performance.now() - before);
    if (!hint || moves > 40) return { moves: 'STUCK', slowest };
    pieces = putPiece(pieces, hint.id, hint.row, hint.col); moves += 1;
  }
  return { moves, slowest: Math.round(slowest) };
};
EXAMPLES[0].levels.forEach(({ pieces }, index) => {
  console.log('livello', index + 1, 'dall\'inizio', JSON.stringify(follow(pieces)));
  const runs = Array.from({ length: 4 }, () => {
    let now = pieces;
    for (let i = 0; i < 25; i += 1) {
      const free = now.filter(({ isOut }) => !isOut);
      const piece = free[Math.floor(random() * free.length)];
      if (isSmall(piece)) { const cells = reachableCells(now, piece); const cell = cells[Math.floor(random() * cells.length)]; now = putPiece(now, piece.id, Math.floor(cell / 5), cell % 5); }
      else { const { min, max } = rangeOf(now, piece); const to = min + Math.floor(random() * (max - min + 1)); now = piece.axis === 'h' ? putPiece(now, piece.id, piece.row, to) : putPiece(now, piece.id, to, piece.col); }
    }
    return follow(now);
  });
  console.log('  dopo 25 mosse a caso', JSON.stringify(runs));
});
