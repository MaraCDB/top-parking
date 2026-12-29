import { at, bush, drawAsphalt, drawBayLines, drawHedge, drawRoad, firTree, flowers, lamp, roundTree } from './scenery.js';

const ROAD_ROOM = 104;
const SIDE_ROOM = 84;
const FRONT_ROOM = 40;
const PLANT_HEIGHT = 112;
const SIDE_HEIGHT = 330;
const KERB = 20;

function drawSides({ left, right, top, bottom }, width) {
  const margin = Math.min(left, width - right) - KERB;
  const scale = Math.min(1.3, margin / 72, (bottom - top) / SIDE_HEIGHT);
  const place = (part) => top + (bottom - top) * part;
  const [west, east] = [margin / 2, width - margin / 2];
  return at(west, place(0.36), roundTree, scale) + at(west, place(0.54), flowers, scale) + at(west, place(0.95), firTree, scale)
    + at(east, place(0.3), lamp, scale) + at(east, place(0.66), roundTree, scale) + at(east, place(0.9), bush('#ff8fb0'), scale * 0.8);
}

function drawFront(bottom, width, height, hasTrees) {
  const room = height - bottom - 8;
  const scale = Math.min(1.1, room / PLANT_HEIGHT);
  const ground = height - room * 0.14;
  const middle = height - room * 0.45;
  const trees = hasTrees ? at(width * 0.09, ground, roundTree, scale) + at(width * 0.92, ground, firTree, scale) : '';
  return trees + at(width * 0.27, middle, flowers, scale) + at(width * 0.44, middle, bush('#ffe14d'), scale * 0.8)
    + at(width * 0.62, middle, flowers, scale) + at(width * 0.77, middle, bush('#ff8fb0'), scale * 0.8);
}

/**
 * Background of the level list, as an SVG: hedge, road, and one car park around the level buttons.
 * `horizon` is the height of the hedge; `lot` is the box of the buttons, with its columns and rows of bays.
 */
export function drawLevelsScene({ width, height, horizon, lot }) {
  const { left, right, top, bottom, columns, rows } = lot;
  const [bayWidth, bayHeight] = [(right - left) / columns, (bottom - top) / rows];
  const lines = Array.from({ length: rows * (columns + 1) }, (_, index) => {
    const x = left + (index % (columns + 1)) * bayWidth;
    const y = top + Math.floor(index / (columns + 1)) * bayHeight;
    return `M${x} ${y + 8}V${y + bayHeight - 8}`;
  }).join('');
  const hedgeEnd = horizon + 18;
  const road = top - hedgeEnd >= ROAD_ROOM ? drawRoad(width, (hedgeEnd + top) / 2) : '';
  const hasSides = left >= SIDE_ROOM;
  const sides = hasSides ? drawSides(lot, width) : '';
  const front = height - bottom >= FRONT_ROOM ? drawFront(bottom, width, height, !hasSides) : '';
  return `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true"><rect y="${horizon}" width="${width}" height="${height - horizon}" fill="#a5d98a"/>${road}${drawHedge(width, horizon)}${drawAsphalt((left + right) / 2, (right - left) / 2 + 8, top - 8, bottom + 8)}${drawBayLines(lines)}${sides}${front}</svg>`;
}
