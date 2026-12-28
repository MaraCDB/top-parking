export function countMoves(pieces, limit) {
  const steps = pieces.map(({ axis }) => (axis === 'h' ? 1 : 5));
  const masks = pieces.map(({ length }, i) => Array.from({ length: 26 }, (_, cell) => { let m = 0; if (cell < 25) for (let k = 0; k < length; k += 1) m |= 1 << (cell + k * steps[i]); return m; }));
  const goals = pieces.map(({ kind, goal }) => (kind === 'ambulance' ? 25 : goal ? goal[0] * 5 + goal[1] : -1));
  const around = Array.from({ length: 25 }, (_, c) => [c - 5, c + 5, c % 5 ? c - 1 : -1, c % 5 < 4 ? c + 1 : -1].filter((n) => n >= 0 && n < 25));
  const powers = pieces.map((_, i) => 26 ** i);
  const first = pieces.map(({ row, col }) => row * 5 + col);
  const keyOf = (s) => s.reduce((sum, cell, i) => sum + cell * powers[i], 0);
  const start = keyOf(first);
  const seen = new Set([start]);
  let layer = [first];
  for (let depth = 0; layer.length; depth += 1) {
    const next = [];
    for (const state of layer) {
      if (goals.every((goal, i) => goal < 0 || state[i] === goal)) return depth;
      if (seen.size > limit) return null;
      let all = 0; for (let i = 0; i < state.length; i += 1) all |= masks[i][state[i]];
      const key = keyOf(state);
      for (let i = 0; i < state.length; i += 1) {
        const at = state[i]; if (at === 25) continue;
        const others = all & ~masks[i][at];
        const add = (cell) => { const k = key + (cell - at) * powers[i]; if (!seen.has(k)) { seen.add(k); const copy = state.slice(); copy[i] = cell; next.push(copy); } };
        if (pieces[i].length === 1) {
          let visited = others | (1 << at); const cells = [at];
          for (const c of cells) for (const n of around[c]) if (!(visited & (1 << n))) { visited |= 1 << n; cells.push(n); add(n); }
        } else {
          const horizontal = steps[i] === 1; const last = 5 - pieces[i].length;
          const place = horizontal ? at % 5 : Math.floor(at / 5);
          for (const way of [-1, 1]) for (let p = place + way, c = at + way * steps[i]; p >= 0 && p <= last && !(masks[i][c] & others); p += way, c += way * steps[i]) add(pieces[i].kind === 'ambulance' && p === 0 ? 25 : c);
        }
      }
    }
    layer = next;
  }
  return null;
}
