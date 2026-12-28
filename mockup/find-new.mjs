import { countMoves } from './fast-solve.mjs';
const cast = [['ambulance', 2], ['fire', 3, 1], ['gelato', 2, 1], ['scooter', 1, 1], ['penguin', 1], ['sofa', 2], ['dino', 2], ['banana', 3]];
const pick = (n) => Math.floor(Math.random() * n);
const cellsOf = ({ length, axis, row, col }) => Array.from({ length }, (_, s) => (axis === 'h' ? row * 5 + col + s : (row + s) * 5 + col));
const end = Date.now() + 40000; let best = 0;
while (Date.now() < end) {
  const taken = new Set(); const goals = new Set([2, 7]); const pieces = []; let ok = true;
  for (const [kind, length, hasGoal] of cast) {
    let piece; let tries = 0;
    do {
      const axis = kind === 'ambulance' || length === 1 || pick(2) ? 'v' : 'h';
      piece = kind === 'ambulance' ? { id: kind, kind, length, axis, row: 3, col: 2 } : { id: kind, kind, length, axis, row: pick(axis === 'v' ? 6 - length : 5), col: pick(axis === 'h' ? 6 - length : 5) };
      tries += 1;
    } while (tries < 60 && cellsOf(piece).some((c) => taken.has(c)));
    if (tries >= 60) { ok = false; break; }
    cellsOf(piece).forEach((c) => taken.add(c));
    if (hasGoal) {
      let goal; tries = 0;
      do { goal = length === 1 ? { ...piece, row: pick(5), col: pick(5) } : piece.axis === 'v' ? { ...piece, row: pick(6 - length) } : { ...piece, col: pick(6 - length) }; tries += 1; }
      while (tries < 30 && ((goal.row === piece.row && goal.col === piece.col) || cellsOf(goal).some((c) => goals.has(c))));
      if (tries >= 30) { ok = false; break; }
      cellsOf(goal).forEach((c) => goals.add(c)); piece.goal = [goal.row, goal.col];
    }
    pieces.push(piece);
  }
  if (!ok) continue;
  const moves = countMoves(pieces, 60000);
  if (moves > best) { best = moves; console.log(moves, pieces.map((p) => `piece('${p.kind}', ${p.length}, '${p.axis}', ${p.row}, ${p.col}${p.goal ? `, [${p.goal}]` : ''})`).join(', ')); }
}
