import { drawPiece } from './art.js';

const INK = '#23264d';
const BAY = 66;
const CAR_SCALE = 0.6;
const LOT_HEIGHT = 156;
const PARKED = ['taxi', null, 'teacher', 'cow', null, 'car', null, 'ambulance', null, 'tub', 'mint', null];
const find = (selector) => document.querySelector(selector);

const at = (x, y, drawing, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${drawing}</g>`;
const outline = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const shadow = (width) => `<ellipse cx="6" cy="2" rx="${width}" ry="9" fill="#5f9a50"/>`;
const roundTree = `${shadow(34)}<path d="M-6 0V-30H6V0z" fill="#b5733c" ${outline}/><path d="M-30-30a21 21 0 0 1-2-36a24 24 0 0 1 40-24a23 23 0 0 1 27 32a19 19 0 0 1-9 30a28 28 0 0 1-32 6a26 26 0 0 1-24-8z" fill="#4fae55" ${outline}/><path d="M-18-66a16 16 0 0 1 16-13" fill="none" stroke="#8fd67f" stroke-width="6" stroke-linecap="round"/>`;
const firTree = `${shadow(30)}<path d="M-5 0V-14H5V0z" fill="#b5733c" ${outline}/><path d="M0-98L18-68H11L25-42H17L31-13Q0-3-31-13L-17-42H-25L-11-68H-18z" fill="#2f8f5b" ${outline}/>`;
const bush = (flower) => `<path d="M-30 18a17 17 0 0 1-3-31a19 19 0 0 1 31-15a19 19 0 0 1 32 14a17 17 0 0 1-1 32a20 20 0 0 1-30 10a20 20 0 0 1-29-10z" fill="#4fae55" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="9" cy="-10" r="6" fill="${flower}" stroke="${INK}" stroke-width="3"/>`;
const lamp = `<path d="M2 2L34-16" stroke="#5f9a50" stroke-width="7" stroke-linecap="round"/><path d="M-6 2V-3H6V2zM0-3V-58" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><circle cy="-66" r="10" fill="#ffe9a0" ${outline}/>`;
const flowers = [[-14, 0, '#ff8fb0'], [0, -9, '#fff'], [13, 1, '#ffe14d'], [1, 9, '#e8483c']].map(([x, y, color]) => `<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="${INK}" stroke-width="2.5"/>`).join('');

function drawLot(centerX, top, bays, firstPiece) {
  const half = (bays * BAY) / 2 + 14;
  const bottom = top + LOT_HEIGHT;
  const shape = `M${centerX - half + 26} ${top}H${centerX + half - 26}Q${centerX + half - 8} ${top} ${centerX + half - 4} ${top + 20}L${centerX + half + 10} ${bottom - 22}Q${centerX + half + 12} ${bottom} ${centerX + half - 10} ${bottom}H${centerX - half + 10}Q${centerX - half - 12} ${bottom} ${centerX - half - 10} ${bottom - 22}L${centerX - half + 4} ${top + 20}Q${centerX - half + 8} ${top} ${centerX - half + 26} ${top}z`;
  const lines = Array.from({ length: bays + 1 }, (_, i) => {
    const offset = (i - bays / 2) * BAY;
    return `M${centerX + offset * 0.98} ${top + 18}L${centerX + offset * 1.02} ${bottom - 16}`;
  }).join('');
  const parked = Array.from({ length: bays }, (_, i) => {
    const kind = PARKED[(firstPiece + i) % PARKED.length];
    if (!kind) return '';
    const length = kind === 'cow' ? 1 : 2;
    return at(centerX + (i - bays / 2) * BAY + (BAY - 100 * CAR_SCALE) / 2, top + (LOT_HEIGHT - length * 100 * CAR_SCALE) / 2, drawPiece(kind, length, 'v'), CAR_SCALE);
  }).join('');
  return `<path d="${shape}" fill="#5f6278" stroke="#e6f2c9" stroke-width="7"/><path d="${lines}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${parked}`;
}

function drawRoad(width, y) {
  const path = `M-60 ${y + 14}C${width * 0.25} ${y + 14} ${width * 0.3} ${y - 14} ${width * 0.55} ${y - 12}S${width * 0.85} ${y + 14} ${width + 60} ${y + 10}`;
  const stripes = [-24, -12, 0, 12, 24].map((offset) => `M-20 ${offset}H20`).join('');
  return `<g fill="none"><path d="${path}" stroke="#e6f2c9" stroke-width="82"/><path d="${path}" stroke="#5f6278" stroke-width="68"/><path d="${path}" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="24 24"/><path d="M-26 0H26" transform="translate(${width * 0.55} ${y - 12})" stroke="#5f6278" stroke-width="66"/><path d="${stripes}" transform="translate(${width * 0.55} ${y - 12})" stroke="#fff" stroke-width="7"/></g>`;
}

function drawScene() {
  const scene = find('#scene');
  const { width: pixelWidth, height: pixelHeight } = scene.getBoundingClientRect();
  if (!pixelWidth || !pixelHeight) return;
  const isWide = pixelWidth > pixelHeight * 1.8;
  const height = isWide ? 380 : 620;
  const width = Math.round((height * pixelWidth) / pixelHeight);
  const middle = width / 2;
  const hedge = Array.from({ length: Math.ceil(width / 50) + 1 }, (_, i) => at(i * 50, 34, bush(i % 2 ? '#ffe14d' : '#ff8fb0'), 0.8)).join('');
  const buttonWidth = (220 * height) / pixelHeight;
  const sideWidth = (width - buttonWidth) / 2;
  const bays = isWide ? Math.max(2, Math.min(6, Math.floor((sideWidth - 60) / BAY))) : Math.min(9, Math.floor((width - 62) / BAY));
  const details = isWide
    ? drawLot(sideWidth / 2, 198, bays, 0) + drawLot(width - sideWidth / 2, 198, bays, 5) + at(middle - 60, 206, flowers) + at(middle + 62, 206, lamp, 0.8)
    : drawLot(middle, 262, bays, 0) + at(46, 258, lamp) + at(width - 60, 236, flowers) + at(42, 530, roundTree) + at(width - 42, 536, firTree) + at(34, 578, flowers) + at(width - 50, 580, bush('#ff8fb0'), 0.7);
  scene.setAttribute('viewBox', `0 0 ${width} ${height}`);
  scene.innerHTML = `<rect y="34" width="${width}" height="${height}" fill="#a5d98a"/>${drawRoad(width, isWide ? 122 : 150)}${hedge}${details}`;
}

new ResizeObserver(drawScene).observe(find('#scene'));

const showGame = (isGame) => {
  find('#home').hidden = isGame;
  find('#game').hidden = !isGame;
  find(isGame ? '#go-home' : '#play').focus({ preventScroll: true });
};
find('#play').addEventListener('click', () => showGame(true));
find('#go-home').addEventListener('click', () => showGame(false));
