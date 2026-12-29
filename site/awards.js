import { COUNTED_KINDS, VEHICLES } from './rules.js';

const TOUR_MOVES = 40;

const countLevels = ({ levels }, goal) => Object.values(levels).filter((level) => level[goal]).length;
const award = (id, title, text, target, count, unit = '') => ({ id, title, text, target, count, unit });
const rides = (kind, title, text, target) => award(kind, title, text, target, (state) => state.rides[kind] ?? 0);

/** The four album pages; a complete page gives its fence. */
export const PAGES = [
  { id: 'vehicles', name: 'Mezzi', color: '#ffb27d', fence: 'tires', awards: [
    rides('ambulance', 'Nino nino!', 'Fai uscire 20 ambulanze', 20),
    rides('bus', 'In orario', 'Porta 10 autobus alla fermata', 10),
    rides('bike', 'Due ruote', 'Sistema 10 biciclette', 10),
    rides('cow', 'Muuu!', 'Porta 5 mucche sul prato', 5),
    rides('fire', 'Pronti a partire', 'Sistema 5 camion dei pompieri', 5),
    rides('gelato', 'Tutti in fila!', 'Sistema 5 furgoni dei gelati', 5),
  ] },
  { id: 'meetings', name: 'Incontri', color: '#ff9fc0', fence: 'ducks', awards: [
    rides('teacher', 'Buongiorno!', 'Trova l’auto della maestra', 1),
    rides('tub', 'Bagnetto', 'Finisci 5 livelli con la vasca', 5),
    rides('sofa', 'Non svegliarlo', 'Finisci 5 livelli con il divano', 5),
    rides('dino', 'Preistoria', 'Finisci 5 livelli con il dinosauro', 5),
    rides('scooter', 'Piccolo ma veloce', 'Sistema 5 monopattini', 5),
    award('everyone', 'Ci siamo tutti', 'Incontra tutti i mezzi', COUNTED_KINDS.length, (state) => COUNTED_KINDS.filter((kind) => state.rides[kind]).length),
  ] },
  { id: 'levels', name: 'Livelli', color: '#8fd9a8', fence: 'sunflowers', awards: [
    award('started', 'Si comincia', 'Supera 5 livelli', 5, (state) => Object.keys(state.levels).length),
    award('halfway', 'Metà strada', 'Supera 15 livelli', 15, (state) => Object.keys(state.levels).length),
    award('finished', 'Capo parcheggio', 'Supera tutti i 30 livelli', 30, (state) => Object.keys(state.levels).length),
    award('alone', 'Faccio da me', 'Supera 10 livelli senza Aiuto', 10, (state) => countLevels(state, 'alone')),
    award('exact', 'Strada giusta', 'Un livello con il minor numero di mosse, senza Aiuto', 1, (state) => countLevels(state, 'exact')),
    award('perfect', 'Neanche una di troppo', '10 livelli con il minor numero di mosse, senza Aiuto', 10, (state) => countLevels(state, 'exact')),
  ] },
  { id: 'moves', name: 'Mosse', color: '#8ecbff', fence: 'candies', awards: [
    award('hundred', 'Cento mosse', 'Fai 100 mosse in tutto', 100, (state) => state.moves),
    award('thousand', 'Gomme consumate', 'Fai 1000 mosse in tutto', 1000, (state) => state.moves),
    award('tour', 'Giro turistico', `Finisci un livello con ${TOUR_MOVES} mosse o più`, TOUR_MOVES, (state) => state.longest, 'record'),
    award('undo', 'Ci ho ripensato', 'Usa Annulla 25 volte', 25, (state) => state.undos),
    award('hint', 'Lampadina', 'Usa Aiuto 10 volte', 10, (state) => state.hints),
    award('restart', 'Da capo!', 'Ricomincia 10 volte', 10, (state) => state.restarts),
  ] },
];

const allAwards = PAGES.flatMap(({ awards }) => awards);

/** Tells whether the counters have reached the award's target. */
export const isWon = (state, { count, target }) => count(state) >= target;

/** Text of an award with the progress made so far. */
export function describe(state, { text, target, count, unit }) {
  if (target === 1) return text;
  return unit ? `${text}: ${unit}\u00a0${count(state)}` : `${text}: ${count(state)}\u00a0di\u00a0${target}`;
}

/** State after a finished level: a replay counts again for vehicles and moves, once for the level goals. */
export function recordWin(state, { level, moves, usedHint }) {
  const ridesNow = { ...state.rides };
  for (const { kind } of level.pieces) {
    const counted = VEHICLES[kind].countsAs ?? kind;
    ridesNow[counted] = (ridesNow[counted] ?? 0) + 1;
  }
  const before = state.levels[level.id];
  const finished = {
    alone: Boolean(before?.alone) || !usedHint,
    exact: Boolean(before?.exact) || (!usedHint && moves <= level.best),
  };
  return {
    ...state,
    rides: ridesNow,
    levels: { ...state.levels, [level.id]: finished },
    moves: state.moves + moves,
    longest: Math.max(state.longest, moves),
  };
}

/** Awards reached but not yet announced, and the state that remembers them as announced. */
export function collectNew(state) {
  const awards = allAwards.filter((award) => !state.won.includes(award.id) && isWon(state, award));
  return { state: { ...state, won: [...state.won, ...awards.map(({ id }) => id)] }, awards };
}

/** Tells whether a fence can be used: the hedge always, the others when their page is complete. */
export function isFenceWon(state, fence) {
  if (fence === 'hedge') return true;
  return Boolean(PAGES.find((page) => page.fence === fence)?.awards.every((award) => isWon(state, award)));
}
