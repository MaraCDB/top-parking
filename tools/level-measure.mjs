import { DEFAULT_SIZE, VEHICLES } from '../site/rules.js';
import { explore, layoutOf, movesOf } from './level-space.mjs';

/**
 * Follows a shortest solution of a start inside an explored layout. `bits` is its difficulty: at each step, log2 of the
 * possible moves over those that keep the solution shortest, added up.
 */
export function measure(space, start) {
  const { models, size, movesFrom } = space;
  const path = [];
  let places = start;
  let bits = 0;
  let open = 0;
  for (let left = movesFrom(start); left > 0; left -= 1) {
    const from = places;
    const moves = movesOf(space, from);
    const good = moves.filter(({ index, to }) => movesFrom(from.with(index, to)) === left - 1);
    bits += Math.log2(moves.length / good.length);
    open += moves.length;
    const [{ index, to }] = good;
    places = from.with(index, to);
    path.push({ kind: models[index].kind, hasLeft: models[index].leaves && to === 0 });
  }
  return {
    moves: path.length,
    bits: Number(bits.toFixed(1)),
    open: Number((open / path.length).toFixed(1)),
    vehicles: models.length,
    free: size ** 2 - models.reduce((sum, { kind }) => sum + VEHICLES[kind].length, 0),
    moved: new Set(path.map(({ kind }) => kind)).size,
    firstLeaving: path.findIndex(({ hasLeft }) => hasLeft) + 1,
  };
}

/** Fewest moves after which some vehicle can leave, whatever happens to the rest of the level; `limit` when it takes that many or more. */
export function soonestLeaving(space, start, limit) {
  const seen = new Set([start.join()]);
  let layer = [start];
  for (let moves = 1; moves < limit; moves += 1) {
    const nextLayer = [];
    for (const places of layer) {
      for (const { index, to } of movesOf(space, places)) {
        if (space.models[index].leaves && to === 0) return moves;
        const next = places.with(index, to);
        const key = next.join();
        if (seen.has(key)) continue;
        seen.add(key);
        nextLayer.push(next);
      }
    }
    layer = nextLayer;
  }
  return limit;
}

/** Measures of a finished level. */
export function measureLevel({ pieces, size = DEFAULT_SIZE }, leavingLimit = 1) {
  const { layout, places } = layoutOf(pieces, size);
  const space = explore(layout, size);
  return { ...measure(space, places), soonest: soonestLeaving(space, places, leavingLimit) };
}
