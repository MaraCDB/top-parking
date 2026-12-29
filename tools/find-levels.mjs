import { parseArgs } from 'node:util';
import { EXIT_COLUMNS, VEHICLES } from '../site/rules.js';
import { LEVELS } from '../site/levels.js';
import { SEARCHES } from './level-plan.mjs';
import { measure, soonestLeaving } from './level-measure.mjs';
import { explore, piecesOf } from './level-space.mjs';

const STATES = { 5: 100_000, 6: 600_000 };
const STARTS_TO_MEASURE = { 5: 100, 6: 400 };
const PATIENCE = 60;
const UPRIGHT_ONLY = ['bus'];
const FLAT_ONLY = ['sofa'];
const PLACES = {
  bus: 'autobus alla fermata', fire: 'pompieri agli idranti', gelato: 'gelati agli ombrelloni', bike: 'bici alla rastrelliera',
  scooter: 'monopattino al suo posto', cart: 'carrello al suo posto', cow: 'mucca sul prato',
};

const { values } = parseArgs({ options: { id: { type: 'string' }, seed: { type: 'string' }, tries: { type: 'string' }, check: { type: 'boolean' } } });
const plan = SEARCHES[values.id];
if (!plan) throw new Error(`Use --id with one of ${Object.keys(SEARCHES).join(', ')}`);
const { size, exits, goals, news, others, leaving } = plan;
const tries = Number(values.tries ?? plan.tries);
const isWithin = (value, [least, most]) => value >= least && value <= most;
const lengthOf = (kind) => VEHICLES[kind].length;

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
const random = createRandom(Number(values.seed ?? plan.seed));
const pick = (count) => Math.floor(random() * count);

function shuffle(list) {
  const shuffled = [...list];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = pick(index + 1);
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

const leavingKinds = ['ambulance', ...(exits === 2 ? ['fire'] : [])];
const required = [...leavingKinds, ...goals, ...news];

function layPiece(kind) {
  const length = lengthOf(kind);
  if (leavingKinds.includes(kind)) return { kind, axis: 'v', line: EXIT_COLUMNS[kind], leaves: true };
  const isSmall = length === 1;
  const isFlat = !isSmall && !UPRIGHT_ONLY.includes(kind) && (FLAT_ONLY.includes(kind) || pick(2) === 1);
  return {
    kind, axis: isFlat ? 'h' : 'v', line: isSmall ? 0 : pick(size), leaves: false,
    ...(goals.includes(kind) && { goal: pick(isSmall ? size * size : size + 1 - length) }),
  };
}

function goalCells({ kind, axis, line, goal }) {
  const length = lengthOf(kind);
  const isFlat = axis === 'h';
  const first = length === 1 ? goal : isFlat ? line * size + goal : goal * size + line;
  return Array.from({ length }, (_, part) => first + part * (isFlat ? 1 : size));
}

function isValid(layout) {
  if (!isWithin(layout.length, plan.vehicles)) return false;
  if (!isWithin(size ** 2 - layout.reduce((sum, { kind }) => sum + lengthOf(kind), 0), plan.free)) return false;
  const lanes = new Map();
  for (const { kind, axis, line } of layout) {
    if (lengthOf(kind) > 1) lanes.set(axis + line, (lanes.get(axis + line) ?? 0) + lengthOf(kind));
  }
  if ([...lanes.values()].some((length) => length >= size)) return false;
  const cells = [
    ...leavingKinds.flatMap((kind) => [EXIT_COLUMNS[kind], size + EXIT_COLUMNS[kind]]),
    ...layout.filter(({ goal }) => goal !== undefined).flatMap(goalCells),
  ];
  return new Set(cells).size === cells.length;
}

function createLayout() {
  for (;;) {
    const count = plan.vehicles[0] + pick(plan.vehicles[1] - plan.vehicles[0] + 1) - required.length;
    const free = others.filter((kind) => !required.includes(kind));
    const layout = [...required, ...shuffle(free).slice(0, count)].map(layPiece);
    if (isValid(layout)) return layout;
  }
}

function changeLayout(layout) {
  for (;;) {
    const next = [...layout];
    for (let times = 1 + pick(3); times > 0; times -= 1) {
      const index = leavingKinds.length + pick(next.length - leavingKinds.length);
      const absent = others.filter((kind) => next.every((piece) => piece.kind !== kind));
      const roll = random();
      if (roll < 0.65 || !absent.length || index < required.length) next[index] = layPiece(next[index].kind);
      else if (roll < 0.85) next[index] = layPiece(absent[pick(absent.length)]);
      else if (roll < 0.92) next.splice(index, 1);
      else next.push(layPiece(absent[pick(absent.length)]));
    }
    if (isValid(next)) return next;
  }
}

/** How far a position is from opening a level: 0 when who leaves is far from its exit and nobody is already at its place. */
const startGap = ({ models }, places) => models.reduce((sum, { leaves, goal, length }, index) => (
  sum + (leaves ? Math.max(0, size - 1 - length - places[index]) : Number(goal === places[index]))), 0);

const isBesideGoal = (goal, place) => Math.abs(Math.floor(goal / size) - Math.floor(place / size)) + Math.abs((goal % size) - (place % size)) === 1;

/** Whether a small vehicle starts right beside its place: a goal that looks already done. */
const hasEasyGoal = ({ models }, places) => models.some(({ goal, length }, index) => length === 1 && goal !== undefined && isBesideGoal(goal, places[index]));

function longestStart(space) {
  let gap = Infinity;
  for (let index = space.count - 1; index >= 0; index -= 1) {
    const here = startGap(space, space.placesAt(index));
    if (here === 0) return space.movesAt(index);
    gap = Math.min(gap, here);
  }
  return -gap;
}

const worthOf = ({ moved, vehicles, bits, moves, open }) => 3 * (moved - vehicles) + bits / moves - Math.max(0, open - 16) / 4;

function bestStart(space, atLeast) {
  const starts = [];
  for (let index = 0; index < space.count; index += 1) {
    if (!isWithin(space.movesAt(index), plan.moves)) continue;
    const places = space.placesAt(index);
    if (startGap(space, places) === 0 && !(plan.farGoals && hasEasyGoal(space, places))) starts.push(places);
  }
  const stride = Math.max(1, Math.floor(starts.length / STARTS_TO_MEASURE[size]));
  let best = null;
  for (let index = 0; index < starts.length; index += stride) {
    const measures = measure(space, starts[index]);
    const worth = worthOf(measures);
    const isStill = measures.moved < measures.vehicles - (size === 5 ? 1 : 0);
    if (isStill || worth <= (best?.worth ?? atLeast) || !isWithin(measures.bits, plan.bits)) continue;
    if (measures.firstLeaving < leaving || soonestLeaving(space, starts[index], leaving) < leaving) continue;
    best = { worth, measures, places: starts[index] };
  }
  return best;
}

function findLevel() {
  let best = null;
  let current = null;
  let stale = 0;
  for (let tried = 0; tried < tries; tried += 1) {
    const layout = current ? changeLayout(current.layout) : createLayout();
    const space = explore(layout, size, STATES[size]);
    const longest = space ? longestStart(space) : -Infinity;
    stale += 1;
    if (!space || longest < (current?.longest ?? -Infinity)) {
      if (stale > PATIENCE) current = null;
      continue;
    }
    if (!current || longest > current.longest) stale = 0;
    current = { layout, longest };
    if (longest < plan.moves[0]) continue;
    const start = bestStart(space, best?.worth ?? -Infinity);
    if (!start) continue;
    best = { ...start, layout };
    if (!values.check) console.error(`try ${tried + 1}:`, JSON.stringify(start.measures));
  }
  return best;
}

const sentenceOf = () => {
  const out = exits === 2 ? 'Ambulanza fuori dal blu, pompieri fuori dal rosso' : 'Ambulanza fuori';
  return `${[out, ...goals.map((kind) => PLACES[kind])].join(', ')}.`;
};

const sourceOf = ({ kind, axis, row, col, goal, leaves }) => {
  const target = goal ? `, [${goal.join(', ')}]` : leaves && kind !== 'ambulance' ? ', EXIT' : '';
  return `      createPiece('${kind}', '${axis}', ${row}, ${col}${target}),`;
};

const found = findLevel();
if (!found) {
  console.log(`${values.id}: nothing found in ${tries} tries`);
  process.exitCode = 1;
} else {
  const pieces = piecesOf(found.layout, found.places, size);
  if (values.check) {
    const shipped = LEVELS.find(({ id }) => id === values.id);
    const isSame = JSON.stringify(shipped?.pieces) === JSON.stringify(pieces);
    console.log(`${values.id}: ${isSame ? 'same as the shipped level' : 'different from the shipped level'}`);
    process.exitCode = isSame ? 0 : 1;
  } else {
    console.log([
      '  {', `    id: '${values.id}',`, ...(size === 5 ? [] : [`    size: ${size},`]), `    best: ${found.measures.moves},`,
      `    goal: '${sentenceOf()}',`, '    pieces: [', ...pieces.map(sourceOf), '    ],', '  },',
    ].join('\n'));
  }
}
