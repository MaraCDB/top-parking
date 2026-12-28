import { INK } from './vehicles.js';

const PALETTE = ['#ff6b6b', '#ffe14d', '#4f9be8', '#fff'];
const outline = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const petals = Array.from({ length: 10 }, (_, i) => `<ellipse cx="0" cy="-25" rx="9" ry="13" transform="rotate(${i * 36})"/>`).join('');
const bush = (flower) => `<path d="M-30 18a17 17 0 0 1-3-31a19 19 0 0 1 31-15a19 19 0 0 1 32 14a17 17 0 0 1-1 32a20 20 0 0 1-30 10a20 20 0 0 1-29-10z" fill="#4fae55" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-17-5q7-9 14-1M6 9q8-8 15 0M-13 15q6-6 12 0" fill="none" stroke="#2e7f3f" stroke-width="5" stroke-linecap="round"/><circle cx="9" cy="-12" r="6" fill="${flower}" stroke="${INK}" stroke-width="3"/>`;

/** The hedge everyone has and the fences won with a full album page: `post(index, step)` draws one element around (0, 0). */
export const FENCES = {
  hedge: { name: 'Siepe', ground: '#8fd06f', side: '#2e7f3f', post: (_, step) => `<g transform="scale(1.03)">${bush(step % 2 ? '#ffe14d' : '#ff8fb0')}</g>` },
  tires: { name: 'Gomme colorate', ground: '#ecd3a0', side: '#171a38', post: (i) => `<g ${outline}><circle r="33" fill="${PALETTE[i % 4]}"/><circle r="24" fill="none" stroke-width="3" stroke-dasharray="5 9"/><circle r="14" fill="#ecd3a0"/></g>` },
  ducks: { name: 'Paperelle', ground: '#8fd8f5', side: '#d99a1f', post: (i) => `<g ${outline}${i % 2 ? ' transform="scale(-1 1)"' : ''}><path d="M-32-6q8 8 20 4h24q18 0 20 14-4 20-30 20t-32-16z" fill="#ffe14d"/><circle cx="14" cy="-14" r="18" fill="#ffe14d"/><path d="M28-20l14 7-13 6z" fill="#ff8a3d"/><path d="M17-19v2" stroke-width="7"/><path d="M-14 12q10 8 20-2" fill="none" stroke-width="4"/></g>` },
  sunflowers: { name: 'Girasoli', ground: '#8fd06f', side: '#2e7f3f', post: () => `<g ${outline}><g fill="#ffd23f" stroke-width="4">${petals}</g><circle r="18" fill="#9a5b34"/><path d="M-6-5v1M6-5v1M-7 5q7 6 14 0" stroke-width="4" fill="none"/></g>` },
  candies: { name: 'Caramelle', ground: '#ffd0e0', side: '#b8527e', post: (i) => `<g ${outline} transform="rotate(${i % 2 ? 35 : -35})"><path d="M-18 0L-38-16V16zM18 0L38-16V16z" fill="${['#ff8fb0', '#8fd9a8', '#c39bf0'][i % 3]}"/><circle r="22" fill="${['#ff8fb0', '#8fd9a8', '#c39bf0'][i % 3]}"/><path d="M-9-19Q3 0-9 19M9-19Q21 0 9 19" stroke="#fff" fill="none"/></g>` },
};
