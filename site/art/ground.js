import { EXIT_COLUMNS } from '../rules.js';
import { FENCES } from './fences.js';
import { INK } from './vehicles.js';

const CELL = 100;
const STROKE = 5;

/** The fence around each size of car park: a bigger one has a narrower fence, so that its cells stay large. */
const FRAMES = {
  5: { edge: 52, posts: 11, firstPost: -28, scale: 0.7, lift: 8, side: 10, line: 4, sign: -92, afterExit: { first: 338, count: 5 } },
  6: { edge: 24.5, posts: 23, firstPost: -14.5, scale: 0.36, lift: 5, side: 6, line: 2, sign: -68 },
};
const SIGN_RADIUS = 34;
const outerEdge = (size) => FRAMES[size].edge + STROKE / 2;
const laneEnd = (size) => FRAMES[size].sign - SIGN_RADIUS - 6;

/** Box of the board drawing, from the far end of the ways out to the fence at the bottom. */
export function viewOf(size) {
  const edge = outerEdge(size);
  const top = laneEnd(size);
  return { left: -edge, top, width: size * CELL + 2 * edge, height: size * CELL + edge - top };
}

const flame = '<path d="M0-29q5 11 13 17 11 9 11 22 0 20-24 20t-24-20q0-11 7-18 2 7 7 8 5-12 10-29z" fill="#e8483f"/><path d="M1 1q9 9 9 17 0 10-10 10t-10-10q0-5 3-8 2 3 4 3 2-6 4-12z" fill="#ffe14d"/>';
const cross = '<path d="M-8-24h16v16h16v16h-16v16h-16v-16h-16v-16h16z" fill="#2f7fd6"/>';

/** Colours and road sign of each way out: the same ones as the vehicle that uses it. */
const EXIT_LOOKS = {
  ambulance: { road: '#4f9be8', barrier: '#2f7fd6', sign: cross },
  fire: { road: '#e8483f', barrier: '#e8483f', sign: flame },
};
const shiftOf = (kind) => (EXIT_COLUMNS[kind] - EXIT_COLUMNS.ambulance) * CELL;
const isBeside = (place) => (kind) => place > 175 + shiftOf(kind) && place < 325 + shiftOf(kind);

const spread = (first, last, count) => Array.from({ length: count }, (_, step) => first + (step * (last - first)) / (count - 1));

const drawRoad = (kind, size) => {
  const top = laneEnd(size);
  const { road, sign } = EXIT_LOOKS[kind];
  return `<g transform="translate(${shiftOf(kind)} 0)"><rect x="196" y="${top}" width="108" height="${8 - top}" fill="${road}"/><path d="M196 ${top}V-8M304 ${top}V-8" stroke="${INK}" stroke-width="5"/><g transform="translate(250 ${FRAMES[size].sign})"><circle r="${SIGN_RADIUS}" fill="#fff" stroke="${INK}" stroke-width="4"/>${sign}</g></g>`;
};
const drawDoor = (kind) => `<g transform="translate(${shiftOf(kind)} 0)"><rect x="199" y="-14" width="102" height="24" fill="${EXIT_LOOKS[kind].road}"/><path d="M214 12l36-20 36 20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const drawBays = (size) => Array.from({ length: (size + 1) ** 2 }, (_, index) => {
  const x = (index % (size + 1)) * CELL;
  const y = Math.floor(index / (size + 1)) * CELL;
  return `M${x - 11} ${y}h22M${x} ${y - 11}v22`;
}).join('');

/** Car park seen from above, with the given fence around it and at the top the ways out of the given kinds. */
export function drawGround(fence, size, exits) {
  const { ground, side, post } = FENCES[fence];
  const { edge, posts: count, firstPost, scale, lift, side: depth, line, afterExit } = FRAMES[size];
  const width = size * CELL;
  const lastPost = width - firstPost;
  const drawPost = (x, y, index, step) => `<g transform="translate(${x} ${y}) scale(${scale})">${post(index, step)}</g>`;
  const places = spread(firstPost, lastPost, count);
  const topPlaces = afterExit
    ? [...places.filter((place) => place < afterExit.first && !exits.some(isBeside(place))), ...spread(afterExit.first, lastPost, afterExit.count)]
    : places.filter((place) => !exits.some(isBeside(place)));
  const topPosts = topPlaces.map((place, step) => drawPost(place, firstPost, step, step)).join('');
  const otherPosts = places.map((place, step) => drawPost(firstPost, place, step, step) + drawPost(lastPost, place, step + 1, step) + drawPost(place, lastPost, step + 2, step)).join('');
  return `<rect x="${-edge}" y="${-edge}" width="${width + 2 * edge}" height="${width + 2 * edge}" rx="34" fill="${ground}" stroke="${INK}" stroke-width="${STROKE}"/>${exits.map((kind) => drawRoad(kind, size)).join('')}<clipPath id="lot"><rect x="-6" y="-6" width="${width + 12}" height="${width + 12}" rx="14"/></clipPath><rect x="-6" y="-6" width="${width + 12}" height="${width + 12}" rx="14" fill="#6b7596" stroke="${INK}" stroke-width="5"/>${exits.map(drawDoor).join('')}<path clip-path="url(#lot)" d="${drawBays(size)}" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/><g class="solid" style="--side:${side};--lift:${-lift}px;--depth:${depth}px;--line:${line}px">${topPosts}${otherPosts}</g>`;
}

/** Barrier over the way out of a vehicle; it lifts when it has the class `is-open`. */
export function drawBarrier(kind) {
  const { barrier } = EXIT_LOOKS[kind];
  return `<g class="barrier" data-exit="${kind}" transform="translate(${shiftOf(kind)} 0)"><g class="arm"><rect x="190" y="-37" width="122" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M216-35l-9 14M242-35l-9 14M268-35l-9 14M294-35l-9 14" stroke="${barrier}" stroke-width="11"/></g><rect x="164" y="-52" width="34" height="48" rx="9" fill="${barrier}" stroke="${INK}" stroke-width="5"/><circle cx="181" cy="-28" r="7" fill="#fff" stroke="${INK}" stroke-width="4"/></g>`;
}

/** Place drawn on the ground for a vehicle that has one. */
export function drawGoal({ kind, length, axis, goal: [row, col] }) {
  const [width, height] = axis === 'h' ? [length * 100, 100] : [100, length * 100];
  const area = (color, icon) => `<rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="16" fill="#4f5878" stroke="${color}" stroke-width="7" stroke-dasharray="20 12"/>${Array.from({ length }, (_, step) => `<g transform="translate(${axis === 'h' ? step * 100 : 0} ${axis === 'h' ? 0 : step * 100})">${icon}</g>`).join('')}`;
  const hydrant = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" fill="#ff6b6b"><rect x="22" y="44" width="56" height="16" rx="6"/><path d="M34 80V38q0-14 16-14t16 14v42z"/><rect x="28" y="76" width="44" height="10" rx="4"/><circle cx="50" cy="52" r="9" fill="#ffe14d"/></g>`;
  const parasol = `<g stroke="${INK}" stroke-width="4"><circle cx="50" cy="50" r="33" fill="#fff"/>${[0, 90, 180, 270].map((turn) => `<path d="M50 50V17A33 33 0 0 1 73.3 26.7Z" fill="#ff8fb0" transform="rotate(${turn} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="6" fill="#ffe14d"/></g>`;
  const spot = {
    fire: area('#ff8a8a', hydrant),
    gelato: area('#ffb3d1', parasol),
    scooter: `<rect x="6" y="6" width="88" height="88" rx="16" fill="#2b8f6c" stroke="#fff" stroke-width="5"/><g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M27 73H75L63 26M49 26H69"/><circle cx="27" cy="74" r="7" fill="#2b8f6c"/><circle cx="75" cy="74" r="7" fill="#2b8f6c"/></g>`,
    cart: `<rect x="6" y="6" width="88" height="88" rx="16" fill="#d9662b" stroke="#fff" stroke-width="5"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 26H29L39 63H73L81 35H32M35 49H77M50 35L52 63M65 35L63 63"/><circle cx="44" cy="77" r="5"/><circle cx="69" cy="77" r="5"/></g>`,
    bus: `<rect x="6" y="6" width="88" height="288" rx="16" fill="#4f5878" stroke="#ffe14d" stroke-width="7" stroke-dasharray="20 12"/>${[62, 162, 262].map((y) => `<text x="50" y="${y}" font-size="36" text-anchor="middle" fill="#ffe14d">BUS</text>`).join('')}`,
    bike: `<rect x="6" y="6" width="88" height="88" rx="16" fill="#3f7fc4" stroke="#fff" stroke-width="5"/><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="29" cy="60" r="15"/><circle cx="71" cy="60" r="15"/><path d="M29 60L41 38H62L71 60M41 38L50 60L62 38M29 60H50M37 32h9M62 38V29h8"/></g>`,
    cow: `<rect x="6" y="6" width="88" height="88" rx="24" fill="#7fce5c" stroke="${INK}" stroke-width="5"/><g fill="none" stroke="#2e7f3f" stroke-width="5" stroke-linecap="round"><path d="M22 40l-4-12M22 40v-15M22 40l5-11M70 34l-4-11M70 34v-14M70 34l5-10M44 80l-4-12M44 80V66M44 80l5-11"/></g><g stroke="${INK}" stroke-width="3"><circle cx="72" cy="70" r="8" fill="#fff"/><circle cx="46" cy="44" r="8" fill="#ffe14d"/><circle cx="24" cy="66" r="7" fill="#ff8fb0"/></g>`,
  }[kind];
  return `<g transform="translate(${col * 100} ${row * 100})">${spot}</g>`;
}

/** Small reminder of a place hidden under other vehicles. */
export const drawBadge = (piece) => `<g class="badge" data-goal="${piece.id}" transform="translate(${piece.goal[1] * 100 + 2} ${piece.goal[0] * 100 + 2}) scale(.46)">${drawGoal({ ...piece, goal: [0, 0] })}</g>`;

/** Empty speech bubble, pointing at (0, 0). */
export const drawBubble = () => `<g id="bubble" aria-hidden="true"><path d="M-68-58h136q14 0 14 14v24q0 14-14 14H14L0 12L-14-6h-54q-14 0-14-14v-24q0-14 14-14z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><text lengthAdjust="spacingAndGlyphs" y="-22" font-size="28" text-anchor="middle" fill="${INK}"></text></g>`;
