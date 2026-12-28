import { EXAMPLES } from './boards.js';
import { parseLevel, solve } from './rules.js';
import { solveMix } from './mix-rules.js';
for (const { pieces } of EXAMPLES[0].levels) {
  const path = solveMix(pieces, 400000);
  console.log('Misto', `${pieces.length} pezzi`, path ? `${path.length} mosse` : 'NESSUNA SOLUZIONE', JSON.stringify(path));
}
for (const { title, levels = [] } of EXAMPLES.slice(1)) for (const { rows } of levels) {
  const level = parseLevel(rows);
  const path = solve(level);
  console.log(title, `${level.vehicles.length} mezzi`, path ? `${path.length} mosse` : 'NESSUNA SOLUZIONE', path?.map(({ id, place }) => id + place).join(' '));
}
