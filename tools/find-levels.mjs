import { parseArgs } from 'node:util';
import { EXIT_COLUMNS, DEFAULT_SIZE, VEHICLES, cellsOf, createPiece, isHome, isSmall, isSolved, putPiece } from '../site/rules.js';
import { countMoves, findHint } from '../site/search.js';
import { firstLevelOf } from '../site/levels.js';

const POSITIONS_LIMIT = 60000;
const PLACING_TRIES = 60;
const EXIT_CELLS = [EXIT_COLUMNS.ambulance, DEFAULT_SIZE + EXIT_COLUMNS.ambulance];
const UPRIGHT_ONLY = ['bus'];
const FLAT_ONLY = ['sofa'];

const { values } = parseArgs({
  options: {
    level: { type: 'string' },
    cast: { type: 'string' },
    moves: { type: 'string' },
    seed: { type: 'string', default: '1' },
    seconds: { type: 'string', default: '60' },
  },
});
const level = Number(values.level);
const cast = [...new Set(values.cast?.split(','))];
const wantedMoves = Number(values.moves);

function createRandom(seed) {
  let state = seed >>> 0;
  return (count) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) % count;
  };
}

function pickAxis(kind, pick) {
  if (FLAT_ONLY.includes(kind)) return 'h';
  if (kind === 'ambulance' || UPRIGHT_ONLY.includes(kind) || VEHICLES[kind].length === 1) return 'v';
  return pick(2) ? 'v' : 'h';
}

function pickPiece(kind, pick) {
  const axis = pickAxis(kind, pick);
  const places = DEFAULT_SIZE + 1 - VEHICLES[kind].length;
  if (kind === 'ambulance') return createPiece(kind, axis, places - 1 - pick(2), EXIT_COLUMNS.ambulance);
  return axis === 'h'
    ? createPiece(kind, axis, pick(DEFAULT_SIZE), pick(places))
    : createPiece(kind, axis, pick(places), pick(DEFAULT_SIZE));
}

function pickGoal(piece, pick) {
  const places = DEFAULT_SIZE + 1 - piece.length;
  if (isSmall(piece)) return [pick(DEFAULT_SIZE), pick(DEFAULT_SIZE)];
  return piece.axis === 'h' ? [piece.row, pick(places)] : [pick(places), piece.col];
}

function pickFree(create, taken) {
  for (let tries = 0; tries < PLACING_TRIES; tries += 1) {
    const found = create();
    const cells = cellsOf(found);
    if (cells.some((cell) => taken.has(cell))) continue;
    cells.forEach((cell) => taken.add(cell));
    return found;
  }
  return null;
}

function createBoard(pick) {
  const taken = new Set();
  const goalCells = new Set(EXIT_CELLS);
  const pieces = [];
  for (const kind of cast) {
    const piece = pickFree(() => pickPiece(kind, pick), taken);
    if (!piece) return null;
    if (VEHICLES[kind].hasGoal) {
      const target = pickFree(() => {
        const [row, col] = pickGoal(piece, pick);
        return { ...piece, row, col };
      }, goalCells);
      if (!target) return null;
      piece.goal = [target.row, target.col];
      if (isHome(piece)) return null;
    }
    pieces.push(piece);
  }
  return pieces;
}

function solve(start) {
  const steps = [];
  for (let pieces = start; !isSolved(pieces);) {
    const { id, row, col } = findHint(pieces);
    steps.push({ id, row, col });
    pieces = putPiece(pieces, id, row, col);
  }
  return steps;
}

const describePiece = ({ kind, axis, row, col, goal }) => `createPiece('${kind}', '${axis}', ${row}, ${col}${goal ? `, [${goal.join(', ')}]` : ''})`;

if (!level || !wantedMoves || !cast.includes('ambulance') || cast.some((kind) => !(firstLevelOf[kind] <= level))) {
  console.error('Usage: node tools/find-levels.mjs --level 12 --cast ambulance,bus,... --moves 7 [--seed 1] [--seconds 60]\nEvery vehicle must be known and must have arrived by that level; the ambulance is always there.');
  process.exit(1);
}

const pick = createRandom(Number(values.seed));
const end = performance.now() + Number(values.seconds) * 1000;
while (performance.now() < end) {
  const pieces = createBoard(pick);
  if (!pieces || countMoves(pieces, DEFAULT_SIZE, POSITIONS_LIMIT) !== wantedMoves) continue;
  const steps = solve(pieces);
  const still = cast.filter((kind) => !steps.some(({ id }) => id === kind));
  if (still.length > 1) continue;
  console.log(`still: ${still.join() || 'none'} | ${steps.map(({ id, row, col }) => `${id} ${row},${col}`).join(' > ')}\n[${pieces.map(describePiece).join(', ')}]`);
}
