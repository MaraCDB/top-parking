const OUT = 25;

/** Returns the first move of a shortest solution as { id, row, col, isOut }, or null when the level is already solved. */
export function findHint(pieces) {
  const steps = pieces.map(({ axis }) => (axis === 'h' ? 1 : 5));
  const masks = pieces.map(({ length }, i) => Array.from({ length: OUT + 1 }, (_, cell) => {
    let mask = 0;
    if (cell < OUT) for (let step = 0; step < length; step += 1) mask |= 1 << (cell + step * steps[i]);
    return mask;
  }));
  const goals = pieces.map(({ kind, goal }) => (kind === 'ambulance' ? OUT : goal ? goal[0] * 5 + goal[1] : -1));
  const isGoal = (state) => goals.every((goal, i) => goal < 0 || state[i] === goal);
  const around = Array.from({ length: OUT }, (_, cell) => [cell - 5, cell + 5, cell % 5 ? cell - 1 : -1, cell % 5 < 4 ? cell + 1 : -1].filter((next) => next >= 0 && next < OUT));
  const powers = pieces.map((_, i) => 26 ** i);
  const start = pieces.map(({ row, col, isOut }) => (isOut ? OUT : row * 5 + col));
  if (isGoal(start)) return null;
  const startKey = start.reduce((sum, cell, i) => sum + cell * powers[i], 0);
  const seen = new Set([startKey]);
  const queue = [{ state: start, key: startKey, first: null }];
  for (const { state, key, first } of queue) {
    const all = state.reduce((mask, cell, i) => mask | masks[i][cell], 0);
    for (let i = 0; i < state.length; i += 1) {
      const at = state[i];
      if (at === OUT) continue;
      const others = all & ~masks[i][at];
      const targets = [];
      if (pieces[i].length === 1) {
        let visited = others | (1 << at);
        const cells = [at];
        for (const cell of cells) for (const next of around[cell]) {
          if (visited & (1 << next)) continue;
          visited |= 1 << next;
          cells.push(next);
          targets.push(next);
        }
      } else {
        const last = 5 - pieces[i].length;
        const from = steps[i] === 1 ? at % 5 : Math.floor(at / 5);
        for (const way of [-1, 1]) {
          for (let spot = from + way, cell = at + way * steps[i]; spot >= 0 && spot <= last && !(masks[i][cell] & others); spot += way, cell += way * steps[i]) targets.push(pieces[i].kind === 'ambulance' && spot === 0 ? OUT : cell);
        }
      }
      for (const cell of targets) {
        const nextKey = key + (cell - at) * powers[i];
        if (seen.has(nextKey)) continue;
        seen.add(nextKey);
        const next = state.slice();
        next[i] = cell;
        const move = first ?? { id: pieces[i].id, row: cell === OUT ? 0 : Math.floor(cell / 5), col: cell === OUT ? pieces[i].col : cell % 5, isOut: cell === OUT };
        if (isGoal(next)) return move;
        queue.push({ state: next, key: nextKey, first: move });
      }
    }
  }
  return null;
}
