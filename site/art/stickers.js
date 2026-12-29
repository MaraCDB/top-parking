import { VEHICLES } from '../rules.js';
import { INK, drawPiece } from './vehicles.js';

const ALONE = 0.92;
const ALONE_SMALLER = { scooter: 0.76, cart: 0.8 };
const SCALES = { 1: 1.55, 2: 0.9, 3: 0.64 };
const put = (kind, x, y, turn, zoom = 1) => {
  const { length } = VEHICLES[kind];
  const isAcross = kind === 'sofa';
  return `<g transform="translate(${x} ${y}) rotate(${isAcross ? 0 : turn}) scale(${SCALES[length] * zoom}) translate(${isAcross ? '-100 -50' : `-50 ${length * -50}`})">${drawPiece(kind, length, isAcross ? 'h' : 'v')}</g>`;
};
const line = (d, color, width) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 10}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const text = (value, x, y, size, color) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${color}" stroke="none">${value}</text>`;
const wheel = '<circle cx="100" cy="100" r="78" fill="#4f5878"/><circle cx="100" cy="100" r="42" fill="#dfe6f5"/><circle cx="100" cy="100" r="12" fill="#fff"/>';
const star = 'M100 62l11 23 25 3-18 17 4 25-22-12-22 12 4-25-18-17 25-3z';

const ICONS = {
  everyone: put('taxi', 48, 68, -14, 0.72) + put('teacher', 100, 56, 0, 0.72) + put('banana', 154, 70, 14, 0.72) + put('penguin', 60, 154, -8, 0.5) + put('cow', 112, 150, 6, 0.55) + put('bike', 164, 154, 10, 0.5),
  started: `<path d="M92 120h16v68H92z" fill="#dfe6f5"/><rect x="38" y="14" width="124" height="118" rx="24" fill="#4f9be8"/>${text('P', 100, 108, 100, '#fff')}`,
  halfway: `${line('M40 184C40 120 150 150 142 92S70 84 74 34', '#6b7596', 34)}<path d="M40 184C40 120 150 150 142 92S70 84 74 34" fill="none" stroke="#fff" stroke-dasharray="14 12"/><path d="M142 98V22" stroke-width="8"/><path d="M142 22l44 18-44 20z" fill="#ff6b6b"/>`,
  finished: `<path d="M56 38H22c0 40 16 54 42 56M144 38h34c0 40-16 54-42 56" fill="none" stroke-width="9"/><path d="M50 20h100v50q0 52-50 56-50-4-50-56z" fill="#ffd23f"/><path d="M88 126h24v28H88z" fill="#ffb52e"/><rect x="58" y="152" width="84" height="28" rx="8" fill="#b56b3f"/>${text('P', 100, 96, 68, INK)}`,
  alone: `<circle cx="100" cy="100" r="76" fill="#4f5878"/><circle cx="100" cy="100" r="54" fill="#fff6e3"/><path d="M48 90Q100 66 152 90v22l-36 6-8 36H92l-8-36-36-6z" fill="#4f5878"/><circle cx="100" cy="104" r="15" fill="#ffe14d"/>`,
  exact: `<circle cx="100" cy="106" r="76" fill="#ff6b6b"/><circle cx="100" cy="106" r="54" fill="#fff"/><circle cx="100" cy="106" r="32" fill="#ff6b6b"/><path d="M100 106L160 40" stroke-width="10"/><path d="M144 34l12-24 10 22 22 8-24 14z" fill="#ffe14d"/>`,
  perfect: `<path d="M62 112L40 188l30-12 18 18 14-60zM138 112l22 76-30-12-18 18-14-60z" fill="#4f9be8"/><circle cx="100" cy="92" r="66" fill="#ffd23f"/><circle cx="100" cy="92" r="48" fill="#fff6c2"/><path d="${star}" fill="#ff8a5c"/>`,
  hundred: `<path d="M20 138a80 80 0 0 1 160 0v18H20z" fill="#fff"/><path d="M40 132a60 60 0 0 1 24-42" fill="none" stroke="#2e9e57" stroke-width="12"/><path d="M136 90a60 60 0 0 1 24 42" fill="none" stroke="#ff6b6b" stroke-width="12"/><path d="M100 138l34-46" stroke-width="9"/><circle cx="100" cy="138" r="11" fill="#ffe14d"/>${text('100', 100, 100, 28, INK)}`,
  thousand: `${wheel}<g transform="rotate(-32 100 100)"><rect x="66" y="12" width="68" height="34" rx="12" fill="#ffd9b0"/><path d="M90 22v14M100 22v14M110 22v14" stroke-width="4"/></g><path d="M74 96h8M118 96h8M82 122q18-14 36 0" fill="none" stroke-width="6"/>`,
  tour: `${put('car', 100, 118, 0, 0.92)}<rect x="66" y="88" width="68" height="34" rx="7" fill="#b56b3f"/><path d="M88 88V78h24v10" fill="none"/><rect x="60" y="126" width="80" height="34" rx="7" fill="#ff8fb0"/><path d="M80 126v34M120 126v34"/><path d="M100 40V8" stroke-width="7"/><path d="M100 8l36 11-36 13z" fill="#8fd9a8"/>`,
  undo: `${line('M66 158h48a44 44 0 0 0 0-88H62', '#ffb52e', 26)}<path d="M78 28L24 70l54 42z" fill="#ffb52e"/>`,
  hint: `<path d="M70 138c0-24-30-34-30-72a60 60 0 0 1 120 0c0 38-30 48-30 72z" fill="#ffe14d"/><path d="M84 136l-8-54 24 16 24-16-8 54" fill="none" stroke-width="6"/><rect x="70" y="138" width="60" height="38" rx="10" fill="#dfe6f5"/><path d="M72 157h56"/>`,
  restart: `${line('M152 66A62 62 0 1 0 162 112', '#5fc98a', 26)}<path d="M176 18v66h-66z" fill="#5fc98a"/>`,
};

const drawAlone = (kind) => put(kind, 100, 100, 22, ALONE_SMALLER[kind] ?? ALONE);

/** Sticker of an award or of a kind of vehicle, as an SVG. */
export const drawSticker = (id) => `<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${ICONS[id] ?? drawAlone(id)}</g></svg>`;
