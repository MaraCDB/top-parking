import { VEHICLES } from '../rules.js';
import { at, bush, drawAsphalt, drawBayLines, drawHedge, drawRoad, firTree, flowers, lamp, roundTree } from './scenery.js';
import { drawPiece } from './vehicles.js';

const BAY = 66;
const CAR_SCALE = 0.6;
const LOT_HEIGHT = 156;

/** Height of the drawing in landscape and in portrait. */
export const LANDSCAPE_HEIGHT = 380;
export const PORTRAIT_HEIGHT = 620;

const PARKED = ['taxi', null, 'teacher', 'cow', null, 'car', null, 'ambulance', null, 'tub', 'mint', null];

function drawLot(centerX, top, bays, firstPiece) {
  const half = (bays * BAY) / 2 + 14;
  const bottom = top + LOT_HEIGHT;
  const lines = Array.from({ length: bays + 1 }, (_, i) => {
    const offset = (i - bays / 2) * BAY;
    return `M${centerX + offset * 0.98} ${top + 18}L${centerX + offset * 1.02} ${bottom - 16}`;
  }).join('');
  const parked = Array.from({ length: bays }, (_, i) => {
    const kind = PARKED[(firstPiece + i) % PARKED.length];
    if (!kind) return '';
    const { length } = VEHICLES[kind] ?? VEHICLES.car;
    return at(centerX + (i - bays / 2) * BAY + (BAY - 100 * CAR_SCALE) / 2, top + (LOT_HEIGHT - length * 100 * CAR_SCALE) / 2, drawPiece(kind, length, 'v'), CAR_SCALE);
  }).join('');
  return `${drawAsphalt(centerX, half, top, bottom)}${drawBayLines(lines)}${parked}`;
}

/**
 * Car park of the home, as an SVG: one large in portrait, two at the sides of the button in landscape.
 * `width` is that of the drawing (380 units high in landscape, 620 in portrait), `buttonWidth` the room kept for the button.
 */
export function drawScene({ isLandscape, width = isLandscape ? 823 : 480, buttonWidth = 220 }) {
  const height = isLandscape ? LANDSCAPE_HEIGHT : PORTRAIT_HEIGHT;
  const middle = width / 2;
  const sideWidth = (width - buttonWidth) / 2;
  const bays = isLandscape ? Math.max(2, Math.min(6, Math.floor((sideWidth - 60) / BAY))) : Math.min(9, Math.floor((width - 62) / BAY));
  const details = isLandscape
    ? drawLot(sideWidth / 2, 198, bays, 0) + drawLot(width - sideWidth / 2, 198, bays, 5) + at(middle - 60, 206, flowers) + at(middle + 62, 206, lamp, 0.8)
    : drawLot(middle, 262, bays, 0) + at(46, 258, lamp) + at(width - 60, 236, flowers) + at(42, 530, roundTree) + at(width - 42, 536, firTree) + at(34, 578, flowers) + at(width - 50, 580, bush('#ff8fb0'), 0.7);
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect y="34" width="${width}" height="${height}" fill="#a5d98a"/>${drawRoad(width, isLandscape ? 122 : 150)}${drawHedge(width, 34)}${details}</svg>`;
}
