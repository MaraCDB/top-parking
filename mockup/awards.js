const KINDS = ['ambulance', 'bus', 'bike', 'cow', 'fire', 'gelato', 'scooter', 'teacher', 'car', 'taxi', 'tub', 'hotdog', 'sofa', 'banana', 'dino', 'penguin'];
const TOUR_MOVES = 40;

export const createStats = () => ({ rides: {}, levels: new Set(), alone: new Set(), exact: new Set(), moves: 0, longest: 0, undos: 0, hints: 0, restarts: 0 });

/** Adds a finished level to the totals; the same level counts again for vehicles and moves, once for the level goals. */
export function recordWin(stats, { level, pieces, moves, best, usedHint }) {
  pieces.forEach(({ kind }) => { stats.rides[kind] = (stats.rides[kind] ?? 0) + 1; });
  stats.levels.add(level);
  if (!usedHint) stats.alone.add(level);
  if (!usedHint && moves <= best) stats.exact.add(level);
  stats.moves += moves;
  stats.longest = Math.max(stats.longest, moves);
}

const award = (id, title, text, target, count, unit = '') => ({ id, title, text, target, count, unit });
const rides = (kind, title, text, target) => award(kind, title, text, target, (stats) => stats.rides[kind] ?? 0);

export const PAGES = [
  { name: 'Mezzi', color: '#ffb27d', awards: [
    rides('ambulance', 'Nino nino!', 'Fai uscire 20 ambulanze', 20),
    rides('bus', 'In orario', 'Porta 10 autobus alla fermata', 10),
    rides('bike', 'Due ruote', 'Sistema 10 biciclette', 10),
    rides('cow', 'Muuu!', 'Porta 5 mucche sul prato', 5),
    rides('fire', 'Pronti a partire', 'Sistema 5 camion dei pompieri', 5),
    rides('gelato', 'Tutti in fila!', 'Sistema 5 furgoni dei gelati', 5),
  ] },
  { name: 'Incontri', color: '#ff9fc0', awards: [
    rides('teacher', 'Buongiorno!', 'Trova l’auto della maestra', 1),
    rides('tub', 'Bagnetto', 'Finisci 5 livelli con la vasca', 5),
    rides('sofa', 'Non svegliarlo', 'Finisci 5 livelli con il divano', 5),
    rides('dino', 'Preistoria', 'Finisci 5 livelli con il dinosauro', 5),
    rides('scooter', 'Piccolo ma veloce', 'Sistema 5 monopattini', 5),
    award('everyone', 'Ci siamo tutti', 'Incontra tutti i mezzi', KINDS.length, (stats) => KINDS.filter((kind) => stats.rides[kind]).length),
  ] },
  { name: 'Livelli', color: '#8fd9a8', awards: [
    award('started', 'Si comincia', 'Supera 5 livelli', 5, (stats) => stats.levels.size),
    award('halfway', 'Metà strada', 'Supera 15 livelli', 15, (stats) => stats.levels.size),
    award('finished', 'Capo parcheggio', 'Supera tutti i 30 livelli', 30, (stats) => stats.levels.size),
    award('alone', 'Faccio da me', 'Supera 10 livelli senza Aiuto', 10, (stats) => stats.alone.size),
    award('exact', 'Strada giusta', 'Un livello con il minor numero di mosse, senza Aiuto', 1, (stats) => stats.exact.size),
    award('perfect', 'Neanche una di troppo', '10 livelli con il minor numero di mosse, senza Aiuto', 10, (stats) => stats.exact.size),
  ] },
  { name: 'Mosse', color: '#8ecbff', awards: [
    award('hundred', 'Cento mosse', 'Fai 100 mosse in tutto', 100, (stats) => stats.moves),
    award('thousand', 'Gomme consumate', 'Fai 1000 mosse in tutto', 1000, (stats) => stats.moves),
    award('tour', 'Giro turistico', `Finisci un livello con ${TOUR_MOVES} mosse o più`, TOUR_MOVES, (stats) => stats.longest, 'record'),
    award('undo', 'Ci ho ripensato', 'Usa Annulla 25 volte', 25, (stats) => stats.undos),
    award('hint', 'Lampadina', 'Usa Aiuto 10 volte', 10, (stats) => stats.hints),
    award('restart', 'Da capo!', 'Ricomincia 10 volte', 10, (stats) => stats.restarts),
  ] },
];

export const isWon = (stats, { count, target }) => count(stats) >= target;
export const describe = (stats, { text, target, count, unit }) => {
  if (target === 1) return text;
  return unit ? `${text}: ${unit}\u00a0${count(stats)}` : `${text}: ${count(stats)}\u00a0di\u00a0${target}`;
};
