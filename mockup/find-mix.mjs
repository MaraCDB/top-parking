import { solveMix } from './mix-rules.js';
import { countMoves } from './fast-solve.mjs';
const CASTS = {
  1: { need: [4, 5], cast: [['ambulance', 2], ['bike', 1, 1], ['tub', 2], ['taxi', 2]] },
  2: { need: [7, 8], cast: [['ambulance', 2], ['bus', 3, 1], ['bike', 1, 1], ['tub', 2], ['hotdog', 3], ['taxi', 2]] },
  3: { need: [8, 14], cast: [['ambulance', 2], ['bus', 3, 1], ['bike', 1, 1], ['cow', 1, 1], ['tub', 2], ['hotdog', 3], ['car', 2]] },
};
const { need, cast } = CASTS[process.argv[2]];
const pick = (n) => Math.floor(Math.random() * n);
const cellsOf = ({ axis, length }, row, col) => Array.from({ length }, (_, k) => (axis === 'h' ? row * 5 + col + k : (row + k) * 5 + col));
const randomCell = (axis, length) => (axis === 'h' ? [pick(5), pick(6 - length)] : [pick(6 - length), pick(5)]);
function build() {
  const taken = new Set(); const goals = new Set(); const pieces = [];
  for (const [kind, length, hasGoal] of cast) {
    const axis = kind === 'ambulance' || length === 1 ? 'v' : Math.random() < 0.6 ? 'h' : 'v';
    let row, col, cells, tries = 0;
    do { [row, col] = kind === 'ambulance' ? [3, 2] : randomCell(axis, length); cells = cellsOf({ axis, length }, row, col); if ((tries += 1) > 40) return null; }
    while (cells.some((c) => taken.has(c)) || (kind !== 'ambulance' && axis === 'v' && length > 1 && col === 2));
    cells.forEach((c) => taken.add(c));
    const piece = { id: kind, kind, length, axis, row, col };
    if (hasGoal) {
      let goal; tries = 0;
      do { goal = randomCell(axis, length); if (length > 1) goal[axis === 'h' ? 0 : 1] = axis === 'h' ? row : col; if ((tries += 1) > 40) return null; }
      while ((goal[0] === row && goal[1] === col) || cellsOf(piece, ...goal).some((c) => goals.has(c)) || (length === 1 && goal[1] === 2));
      cellsOf(piece, ...goal).forEach((c) => goals.add(c));
      piece.goal = goal;
    }
    pieces.push(piece);
  }
  return pieces;
}
const found = []; const counts = {}; const end = Date.now() + 25000;
while (Date.now() < end && found.length < 4) {
  const pieces = build(); if (!pieces) continue;
  const moves = countMoves(pieces, 80000); if (moves === null) continue;
  counts[moves] = (counts[moves] ?? 0) + 1;
  if (moves < need[0] || moves > need[1]) continue;
  const path = solveMix(pieces, 400000); if (!path) continue;
  const moving = new Set(path.map(({ id }) => id)).size;
  if (path.length >= need[0] && path.length <= need[1] && moving >= pieces.length - (cast.length > 4 ? 1 : 0)) found.push({ moves: path.length, moving, pieces });
}
console.log(process.argv[2], JSON.stringify(counts)); found.forEach((level) => console.log(JSON.stringify(level)));
