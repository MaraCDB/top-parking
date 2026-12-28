import { PAGES, isFenceWon } from '../awards.js';
import { FENCES } from '../art/fences.js';
import { NAMES, TARGETS } from '../art/vehicles.js';
import { isHome, isSmall } from '../rules.js';

const countCells = (cells, forward, backward) => {
  if (!cells) return [];
  const count = Math.abs(cells);
  return [`${count} ${count === 1 ? 'casella' : 'caselle'} ${cells > 0 ? forward : backward}`];
};

/** Sentence that tells a hint in words. */
export function hintText(piece, move) {
  const way = move.isOut
    ? 'fuori dal parcheggio'
    : [...countCells(move.row - piece.row, 'in giù', 'in su'), ...countCells(move.col - piece.col, 'a destra', 'a sinistra')].join(' e ');
  return `${NAMES[piece.kind]}: ${way}.`;
}

/** Sentence shown when a level is finished; the last level has its own. */
export function winText(moves, isLast) {
  if (isLast) return 'Hai sistemato tutti i parcheggi!';
  return `Tutto a posto! Hai fatto ${moves} ${moves === 1 ? 'mossa' : 'mosse'}.`;
}

/** Label read aloud for a vehicle: name, position, how it moves and what it has to do. */
export function vehicleLabel(piece) {
  const alongLine = piece.axis === 'h' ? 'scorre a destra e a sinistra' : 'scorre in su e in giù';
  const movement = isSmall(piece) ? 'va dappertutto' : alongLine;
  const target = isHome(piece) ? 'a posto' : TARGETS[piece.kind];
  return [NAMES[piece.kind], `riga ${piece.row + 1}`, `colonna ${piece.col + 1}`, movement, target].filter(Boolean).join(', ');
}

/** Announcement of the awards just won, all of them, and of the fences of the pages they complete. */
export function awardTexts(state, awards) {
  const fences = PAGES
    .filter((page) => page.awards.some((award) => awards.includes(award)) && isFenceWon(state, page.fence))
    .map(({ fence }) => FENCES[fence].name);
  const stickers = awards.length === 1 ? 'Nuova figurina!' : 'Nuove figurine!';
  const pages = fences.length === 1 ? 'Pagina completa!' : 'Pagine complete!';
  return {
    heading: fences.length ? pages : stickers,
    titles: awards.map(({ title }) => title).join(' · '),
    fence: fences.length ? `${fences.length === 1 ? 'Nuovo recinto' : 'Nuovi recinti'}: ${fences.join(', ')}` : '',
  };
}
