import { SIZE, parseLevel, solve } from './rules.js';
const pick = (n) => Math.floor(Math.random() * n);
function randomRows(vehicleCount, hedgeCount) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  grid[3][2] = 'S'; grid[4][2] = 'S';
  for (let i = 0; i < hedgeCount;) { const r = pick(5), c = pick(5); if (c !== 2 && grid[r][c] === '.') { grid[r][c] = '#'; i += 1; } }
  for (let i = 0, tries = 0; i < vehicleCount - 1;) {
    if ((tries += 1) > 60) return null;
    const horizontal = Math.random() < 0.6, length = Math.random() < 0.65 ? 2 : 3;
    const r = pick(horizontal ? 5 : 6 - length), c = pick(horizontal ? 6 - length : 5);
    if (!horizontal && c === 2) continue;
    const cells = Array.from({ length }, (_, k) => (horizontal ? [r, c + k] : [r + k, c]));
    if (cells.some(([y, x]) => grid[y][x] !== '.')) continue;
    cells.forEach(([y, x]) => { grid[y][x] = 'ABCDEFGHIJ'[i]; });
    i += 1;
  }
  return grid.map((line) => line.join(''));
}
for (const hedges of [0, 1, 2, 3]) for (const vehicles of [4, 5, 6, 7, 8, 9]) {
  const best = new Map(); let solvable = 0;
  const end = Date.now() + 4000;
  while (Date.now() < end) {
    const rows = randomRows(vehicles, hedges); if (!rows) continue;
    const path = solve(parseLevel(rows)); if (!path) continue;
    solvable += 1;
    const moving = new Set(path.map(({ id }) => id)).size;
    const old = best.get(path.length);
    if (!old || moving > old.moving) best.set(path.length, { rows, moving });
  }
  const top = [...best.keys()].sort((a, b) => b - a).slice(0, 3);
  console.log(`hedges ${hedges} vehicles ${vehicles} solvable ${solvable}: ` + top.map((m) => `${m} moves/${best.get(m).moving} used ${best.get(m).rows.join(' ')}`).join(' | '));
}
