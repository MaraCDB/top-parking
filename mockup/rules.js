export const SIZE = 5;
export const EXIT_COLUMN = 2;
export const STAR = 'S';

export function parseLevel(rows) {
  const vehicles = new Map();
  const hedges = [];
  rows.forEach((line, row) => [...line].forEach((mark, col) => {
    if (mark === '.') return;
    if (mark === '#') { hedges.push({ row, col }); return; }
    const known = vehicles.get(mark);
    if (!known) vehicles.set(mark, { id: mark, row, col, length: 1, axis: 'v' });
    else { known.length += 1; known.axis = row === known.row ? 'h' : 'v'; }
  }));
  return { hedges, vehicles: [...vehicles.values()] };
}

export function occupiedCells(hedges, vehicles, exceptId) {
  const cells = new Set(hedges.map(({ row, col }) => row * SIZE + col));
  for (const { id, row, col, length, axis } of vehicles) {
    if (id === exceptId) continue;
    for (let step = 0; step < length; step += 1) cells.add(axis === 'h' ? row * SIZE + col + step : (row + step) * SIZE + col);
  }
  return cells;
}

export function findRange(hedges, vehicles, vehicle) {
  const cells = occupiedCells(hedges, vehicles, vehicle.id);
  const start = vehicle.axis === 'h' ? vehicle.col : vehicle.row;
  const isFree = (place) => place >= 0 && place < SIZE
    && !cells.has(vehicle.axis === 'h' ? vehicle.row * SIZE + place : place * SIZE + vehicle.col);
  let min = start;
  let max = start;
  while (isFree(min - 1)) min -= 1;
  while (isFree(max + vehicle.length)) max += 1;
  return { min, max };
}

export function moveVehicle(vehicle, place) {
  return vehicle.axis === 'h' ? { ...vehicle, col: place } : { ...vehicle, row: place };
}

export function canExit(hedges, vehicles) {
  return findRange(hedges, vehicles, vehicles.find(({ id }) => id === STAR)).min === 0;
}

export function solve({ hedges, vehicles }) {
  const keyOf = (list) => list.map(({ row, col, axis }) => (axis === 'h' ? col : row)).join('');
  const seen = new Set([keyOf(vehicles)]);
  let layer = [{ vehicles, path: [] }];
  while (layer.length) {
    const next = [];
    for (const state of layer) {
      if (canExit(hedges, state.vehicles)) return [...state.path, { id: STAR, place: 0 }];
      state.vehicles.forEach((vehicle, index) => {
        const { min, max } = findRange(hedges, state.vehicles, vehicle);
        const start = vehicle.axis === 'h' ? vehicle.col : vehicle.row;
        for (let place = min; place <= max; place += 1) {
          if (place === start) continue;
          const moved = state.vehicles.with(index, moveVehicle(vehicle, place));
          const key = keyOf(moved);
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ vehicles: moved, path: [...state.path, { id: vehicle.id, place }] });
        }
      });
    }
    layer = next;
  }
  return null;
}
