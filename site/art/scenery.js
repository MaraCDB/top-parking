import { INK } from './vehicles.js';

const outline = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const shadow = (width) => `<ellipse cx="6" cy="2" rx="${width}" ry="9" fill="#5f9a50"/>`;

/** Puts a drawing made around (0, 0) at a point. */
export const at = (x, y, drawing, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${drawing}</g>`;

/** Plants and lamp, standing on (0, 0). */
export const roundTree = `${shadow(34)}<path d="M-6 0V-30H6V0z" fill="#b5733c" ${outline}/><path d="M-30-30a21 21 0 0 1-2-36a24 24 0 0 1 40-24a23 23 0 0 1 27 32a19 19 0 0 1-9 30a28 28 0 0 1-32 6a26 26 0 0 1-24-8z" fill="#4fae55" ${outline}/><path d="M-18-66a16 16 0 0 1 16-13" fill="none" stroke="#8fd67f" stroke-width="6" stroke-linecap="round"/>`;
export const firTree = `${shadow(30)}<path d="M-5 0V-14H5V0z" fill="#b5733c" ${outline}/><path d="M0-98L18-68H11L25-42H17L31-13Q0-3-31-13L-17-42H-25L-11-68H-18z" fill="#2f8f5b" ${outline}/>`;
export const bush = (flower) => `<path d="M-30 18a17 17 0 0 1-3-31a19 19 0 0 1 31-15a19 19 0 0 1 32 14a17 17 0 0 1-1 32a20 20 0 0 1-30 10a20 20 0 0 1-29-10z" fill="#4fae55" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="9" cy="-10" r="6" fill="${flower}" stroke="${INK}" stroke-width="3"/>`;
export const lamp = `<path d="M2 2L34-16" stroke="#5f9a50" stroke-width="7" stroke-linecap="round"/><path d="M-6 2V-3H6V2zM0-3V-58" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><circle cy="-66" r="10" fill="#ffe9a0" ${outline}/>`;
export const flowers = [[-14, 0, '#ff8fb0'], [0, -9, '#fff'], [13, 1, '#ffe14d'], [1, 9, '#e8483c']].map(([x, y, color]) => `<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="${INK}" stroke-width="2.5"/>`).join('');

/** Row of bushes along the whole width, centred on `y`. */
export const drawHedge = (width, y) => Array.from({ length: Math.ceil(width / 50) + 1 }, (_, i) => at(i * 50, y, bush(i % 2 ? '#ffe14d' : '#ff8fb0'), 0.8)).join('');

/** Asphalt with its kerb, a little wider at the bottom. */
export function drawAsphalt(centerX, half, top, bottom) {
  const shape = `M${centerX - half + 26} ${top}H${centerX + half - 26}Q${centerX + half - 8} ${top} ${centerX + half - 4} ${top + 20}L${centerX + half + 10} ${bottom - 22}Q${centerX + half + 12} ${bottom} ${centerX + half - 10} ${bottom}H${centerX - half + 10}Q${centerX - half - 12} ${bottom} ${centerX - half - 10} ${bottom - 22}L${centerX - half + 4} ${top + 20}Q${centerX - half + 8} ${top} ${centerX - half + 26} ${top}z`;
  return `<path d="${shape}" fill="#5f6278" stroke="#e6f2c9" stroke-width="7"/>`;
}

/** White lines between the parking bays. */
export const drawBayLines = (path) => `<path d="${path}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;

/** Road along the whole width, around `y`: it winds by `bend` and may have a crossing. */
export function drawRoad(width, y, { bend = 14, hasCrossing = true } = {}) {
  const path = `M-60 ${y + bend}C${width * 0.25} ${y + bend} ${width * 0.3} ${y - bend} ${width * 0.55} ${y - 0.86 * bend}S${width * 0.85} ${y + bend} ${width + 60} ${y + 0.71 * bend}`;
  const stripes = [-24, -12, 0, 12, 24].map((offset) => `M-20 ${offset}H20`).join('');
  const crossing = `<path d="M-26 0H26" transform="translate(${width * 0.55} ${y - 0.86 * bend})" stroke="#5f6278" stroke-width="66"/><path d="${stripes}" transform="translate(${width * 0.55} ${y - 0.86 * bend})" stroke="#fff" stroke-width="7"/>`;
  return `<g fill="none"><path d="${path}" stroke="#e6f2c9" stroke-width="82"/><path d="${path}" stroke="#5f6278" stroke-width="68"/><path d="${path}" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="24 24"/>${hasCrossing ? crossing : ''}</g>`;
}
