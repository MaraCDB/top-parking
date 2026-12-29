import { at, bush, drawHedge, drawRoad, firTree, flowers, roundTree } from './scenery.js';

const ROAD_HALF = 34;
const ROAD_WIDTH = 82;
const ROAD_BEND = 4;
const LANE_OVERLAP = 14;
const HEDGE_ROOM = 22;
const HEDGE_SCALE = 0.9;
const CANDIDATES = 160;
const GAP = 6;

/** Decorations of the lawn around their foot, with the box they fill: [left, top, right, bottom]. */
const PLANTS = [
  { drawing: roundTree, box: [-37, -96, 41, 12] },
  { drawing: firTree, box: [-33, -101, 37, 12] },
  { drawing: at(0, 0, bush('#ff8fb0'), 0.8), box: [-33, -32, 33, 28] },
  { drawing: flowers, box: [-22, -17, 21, 17] },
  { drawing: roundTree, box: [-37, -96, 41, 12] },
  { drawing: flowers, box: [-22, -17, 21, 17] },
  { drawing: at(0, 0, bush('#ffe14d'), 0.8), box: [-33, -32, 33, 28] },
  { drawing: firTree, box: [-33, -101, 37, 12] },
  { drawing: flowers, box: [-22, -17, 21, 17] },
  { drawing: flowers, box: [-22, -17, 21, 17] },
];

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
const areApart = (one, other) => one.right + GAP <= other.left || other.right + GAP <= one.left
  || one.bottom + GAP <= other.top || other.bottom + GAP <= one.top;

/** Number between 0 and 1 of an even sequence, always the same for the same index and base. */
function spread(index, base) {
  let value = 0;
  let part = 1;
  for (let rest = index; rest > 0; rest = Math.floor(rest / base)) {
    part /= base;
    value += part * (rest % base);
  }
  return value;
}

/** Heights of the street and of the hedge behind it, for exits that end at `laneTop` with cells of `cell` pixels. */
export function placeStreet({ laneTop, cell }) {
  const scale = clamp(cell, 24, 64) / ROAD_WIDTH;
  const middle = laneTop + (LANE_OVERLAP - ROAD_HALF) * scale;
  const half = (ROAD_WIDTH / 2 + ROAD_BEND) * scale;
  return { scale, middle, top: middle - half, bottom: middle + half, horizon: middle - half - HEDGE_ROOM * scale * HEDGE_SCALE };
}

/** Places on the lawn for the plants, each one far from the others and never over the `taken` boxes. */
export function placePlants({ width, height, lawnTop, taken }) {
  const scale = clamp(Math.sqrt(width * height) / 850, 0.55, 1.15);
  const placed = [];
  for (const { drawing, box } of PLANTS) {
    const [left, top, right, bottom] = box.map((side) => side * scale);
    let best = null;
    for (let index = 1; index <= CANDIDATES; index += 1) {
      const x = GAP - left + spread(index, 2) * (width - 2 * GAP + left - right);
      const y = lawnTop + GAP - top + spread(index, 3) * (height - lawnTop - 2 * GAP + top - bottom);
      const spot = { x, y, scale, drawing, left: x + left, top: y + top, right: x + right, bottom: y + bottom };
      const isFree = spot.top >= lawnTop && spot.bottom <= height && spot.left >= 0 && spot.right <= width
        && [...taken, ...placed].every((other) => areApart(spot, other));
      if (!isFree) continue;
      const room = Math.min(...placed.map((other) => Math.hypot(other.x - x, other.y - y)), width + height);
      if (!best || room > best.room) best = { ...spot, room };
    }
    if (best) placed.push(best);
  }
  return placed.sort((one, other) => one.y - other.y);
}

/**
 * Background of a level, as an SVG in pixels: hedge, street where the exits end, and a lawn with a few plants.
 * `street` comes from `placeStreet`; `taken` are the boxes of the car park, the text and the buttons.
 */
export function drawPlayScene({ width, height, street, taken }) {
  const { scale, middle, bottom, horizon } = street;
  const plants = placePlants({ width, height, lawnTop: bottom, taken });
  return `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><rect y="${horizon}" width="${width}" height="${height - horizon}" fill="#a5d98a"/>`
    + at(0, horizon, drawHedge(width / scale / HEDGE_SCALE, 0), scale * HEDGE_SCALE)
    + at(0, middle, drawRoad(width / scale, 0, { bend: ROAD_BEND, hasCrossing: false }), scale)
    + `${plants.map(({ x, y, drawing, scale: size }) => at(x, y, drawing, size)).join('')}</svg>`;
}
