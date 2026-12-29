import { FENCES } from './fences.js';
import { INK } from './vehicles.js';

const POSTS_PER_SIDE = 11;
const POST_GAP = 55.6;
const POST_SCALE = 0.7;
const FIRST_POST = -28;
const LAST_POST = 528;

const road = `<rect x="196" y="-172" width="108" height="180" fill="#5d6685"/><path d="M196-172V-8M304-172V-8" stroke="${INK}" stroke-width="5"/><path d="M250-105v-42m-17 15l17-17 17 17" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
const bays = Array.from({ length: 36 }, (_, index) => `M${(index % 6) * 100 - 11} ${Math.floor(index / 6) * 100}h22M${(index % 6) * 100} ${Math.floor(index / 6) * 100 - 11}v22`).join('');

/** Car park seen from above, with the given fence around it and the way out at the top. */
export function drawGround(fence) {
  const { ground, side, post } = FENCES[fence];
  const drawPost = (x, y, index, step) => `<g transform="translate(${x} ${y}) scale(${POST_SCALE})">${post(index, step)}</g>`;
  const posts = Array.from({ length: POSTS_PER_SIDE }, (_, step) => {
    const place = FIRST_POST + step * POST_GAP;
    const isBesideRoad = place < 175 || place > 325;
    return drawPost(FIRST_POST, place, step, step) + drawPost(LAST_POST, place, step + 1, step) + drawPost(place, LAST_POST, step + 2, step)
      + (isBesideRoad ? drawPost(place, FIRST_POST, step, step) : '');
  }).join('');
  return `<rect x="-52" y="-52" width="604" height="604" rx="34" fill="${ground}" stroke="${INK}" stroke-width="5"/>${road}<clipPath id="lot"><rect x="-6" y="-6" width="512" height="512" rx="14"/></clipPath><rect x="-6" y="-6" width="512" height="512" rx="14" fill="#6b7596" stroke="${INK}" stroke-width="5"/><rect x="199" y="-14" width="102" height="24" fill="#6b7596"/><path clip-path="url(#lot)" d="${bays}" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/><g class="solid" style="--side:${side}">${posts}</g>`;
}

/** Barrier over the way out; it lifts when the board has the class `is-open`. */
export function drawBarrier() {
  return `<g class="barrier"><g class="arm"><rect x="190" y="-37" width="122" height="18" rx="9" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M216-35l-9 14M242-35l-9 14M268-35l-9 14M294-35l-9 14" stroke="#e8483f" stroke-width="11"/></g><rect x="164" y="-52" width="34" height="48" rx="9" fill="#ffe14d" stroke="${INK}" stroke-width="5"/><circle cx="181" cy="-28" r="7" fill="${INK}"/></g>`;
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
