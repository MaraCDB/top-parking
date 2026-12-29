import { PAGES, isFenceWon } from '../awards.js';
import { FENCES } from '../art/fences.js';
import { NAMES, TARGETS, VOICES } from '../art/vehicles.js';
import { isHome, isSmall } from '../rules.js';

const MOVEMENT_RULE = 'I mezzi lunghi scorrono, i piccoli vanno dappertutto.';
const LEVELS_WITH_RULE = 15;
const TWO_EXITS = 'Ora le uscite sono due: ambulanza al blu, pompieri al rosso.';
const EXIT_GOALS = 'Ambulanza fuori dal blu, pompieri fuori dal rosso, ';

/** What is said of a vehicle that leaves when the board has two ways out. */
const LEAVING = {
  ambulance: {
    way: 'fuori dalla sbarra blu',
    target: 'deve uscire dalla sbarra blu',
    voice: 'Vado al blu!',
    ready: 'La sbarra blu è alzata: l’ambulanza può partire!',
    next: 'Pompieri partiti! Adesso fai uscire l’ambulanza dal blu.',
  },
  fire: {
    way: 'fuori dalla sbarra rossa',
    target: 'deve uscire dalla sbarra rossa',
    voice: 'Vado al rosso!',
    ready: 'La sbarra rossa è alzata: i pompieri possono partire!',
    next: 'Ambulanza partita! Adesso fai uscire i pompieri dal rosso.',
  },
};

/** Kinds of the vehicles that have to leave; each one has its own way out. */
export const exitsOf = (pieces) => pieces.filter(({ leaves }) => leaves).map(({ kind }) => kind);

const hasTwoExits = ({ pieces }) => exitsOf(pieces).length > 1;
const leavingOf = ({ kind, leaves }, exits) => (leaves && exits.length > 1 ? LEAVING[kind] : null);

const withoutExitGoals = (goal) => {
  const others = goal.replace(EXIT_GOALS, '');
  return others[0].toUpperCase() + others.slice(1);
};

/** Goal of a level, with the movement rule in the first levels and the news of the second exit, in place of the vehicles that leave, where it first appears. */
export function levelText(levels, index) {
  const isNews = levels.findIndex(hasTwoExits) === index;
  const { goal } = levels[index];
  return [isNews ? `${TWO_EXITS} ${withoutExitGoals(goal)}` : goal, index < LEVELS_WITH_RULE && MOVEMENT_RULE].filter(Boolean).join(' ');
}

/** Sentence of the message with the number of the level in front; an empty sentence stays empty. */
export const numberedText = (index, text) => (text ? `LIVELLO ${index + 1}: ${text}` : '');

/** Sentence about the exits: who can leave now, who has left, or the text of the level while nothing has changed. */
export function exitText(pieces, ready, text) {
  const exits = exitsOf(pieces);
  const waiting = pieces.filter(({ leaves, isOut }) => leaves && !isOut);
  if (ready.length > 1) return 'Le sbarre sono alzate: ambulanza e pompieri possono partire!';
  if (ready.length) return leavingOf(ready[0], exits)?.ready ?? 'La sbarra è alzata: l’ambulanza può partire!';
  if (waiting.length === exits.length) return text;
  if (waiting.length) return LEAVING[waiting[0].kind].next;
  return exits.length > 1 ? 'Ambulanza e pompieri partiti! Adesso sistema gli altri.' : 'Ambulanza partita! Adesso sistema gli altri.';
}

/** Words of a vehicle when it is picked up. */
export const voiceOf = (piece, exits) => leavingOf(piece, exits)?.voice ?? VOICES[piece.kind];

const countCells = (cells, forward, backward) => {
  if (!cells) return [];
  const count = Math.abs(cells);
  return [`${count} ${count === 1 ? 'casella' : 'caselle'} ${cells > 0 ? forward : backward}`];
};

/** Sentence that tells a hint in words. */
export function hintText(piece, move, exits = []) {
  const way = move.isOut
    ? leavingOf(piece, exits)?.way ?? 'fuori dal parcheggio'
    : [...countCells(move.row - piece.row, 'in giù', 'in su'), ...countCells(move.col - piece.col, 'a destra', 'a sinistra')].join(' e ');
  return `${NAMES[piece.kind]}: ${way}.`;
}

/** Sentence shown when a level is finished: the moves made, then the fewest possible or, when nothing can be saved, whether the target is won; the last level has its own title. */
export function winText({ moves, best, isExact, isLast }) {
  const title = isLast ? 'Hai sistemato tutti i parcheggi!' : 'Tutto a posto!';
  const count = `Hai fatto ${moves}\u00a0${moves === 1 ? 'mossa' : 'mosse'}`;
  if (moves > best) return `${title}\n${count}.\nSi può fare in ${best}.`;
  return isExact ? `${title}\n${count}: neanche una di troppo!` : `${title}\n${count}.\nPer il bersaglio riprova senza Aiuto.`;
}

const targetOf = ({ kind, leaves, goal }) => (leaves || goal ? TARGETS[kind] : undefined);

/** Label read aloud for a vehicle: name, position, how it moves and what it has to do. */
export function vehicleLabel(piece, exits = []) {
  const alongLine = piece.axis === 'h' ? 'scorre a destra e a sinistra' : 'scorre in su e in giù';
  const movement = isSmall(piece) ? 'va dappertutto' : alongLine;
  const target = isHome(piece) ? 'a posto' : leavingOf(piece, exits)?.target ?? targetOf(piece);
  return [NAMES[piece.kind], `riga ${piece.row + 1}`, `colonna ${piece.col + 1}`, movement, target].filter(Boolean).join(', ');
}

/** One announcement for each award just won; the last award of a page now complete also gives its fence. `page` is the index of the album page. */
export function announcementsOf(state, awards) {
  return awards.map((award, index) => {
    const page = PAGES.findIndex((other) => other.awards.includes(award));
    const { fence, awards: pageAwards } = PAGES[page];
    const isLastOfPage = !awards.slice(index + 1).some((other) => pageAwards.includes(other));
    const givesFence = isLastOfPage && isFenceWon(state, fence);
    return {
      id: award.id,
      page,
      heading: givesFence ? 'Pagina completa!' : 'Nuova figurina!',
      title: award.title,
      fence: givesFence ? `Nuovo recinto: ${FENCES[fence].name}` : '',
    };
  });
}
