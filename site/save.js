import { PAGES, collectNew, isFenceWon } from './awards.js';
import { LEVELS } from './levels.js';
import { COUNTED_KINDS } from './rules.js';

/** Storage key of the saved game; fields may be added to the state, never renamed or removed. */
export const SAVE_KEY = 'top-parking-v1';

const AWARD_IDS = PAGES.flatMap(({ awards }) => awards.map(({ id }) => id));

const asRecord = (value) => (value !== null && typeof value === 'object' ? value : {});
const asCount = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : 0);
const isFinished = ({ levels }, index) => index in LEVELS && Object.hasOwn(levels, LEVELS[index].id);

/** State of a game never played. */
export const createState = () => ({
  levels: {}, rides: {}, moves: 0, longest: 0, undos: 0, hints: 0, restarts: 0, won: [], fence: 'hedge', sound: true,
});

/** Tells whether there is progress to lose: at least one level finished. */
export const hasProgress = ({ levels }) => Object.keys(levels).length > 0;

/** State of a new game, with the sound as the player left it. */
export const resetState = ({ sound }) => ({ ...createState(), sound });

function repairLevels(value) {
  const saved = asRecord(value);
  const finished = LEVELS.filter(({ id }) => Object.hasOwn(saved, id));
  return Object.fromEntries(finished.map(({ id }) => {
    const { alone, exact } = asRecord(saved[id]);
    return [id, { alone: alone === true, exact: exact === true }];
  }));
}

function repairRides(value) {
  const saved = asRecord(value);
  const known = COUNTED_KINDS.filter((kind) => Object.hasOwn(saved, kind));
  return Object.fromEntries(known.map((kind) => [kind, asCount(saved[kind])]));
}

/** Valid state from any saved value: each field is checked alone, and awards already earned are added unannounced. */
export function repairState(value) {
  const saved = asRecord(value);
  const won = Array.isArray(saved.won) ? saved.won : [];
  const { state } = collectNew({
    levels: repairLevels(saved.levels),
    rides: repairRides(saved.rides),
    moves: asCount(saved.moves),
    longest: asCount(saved.longest),
    undos: asCount(saved.undos),
    hints: asCount(saved.hints),
    restarts: asCount(saved.restarts),
    won: [...new Set(won)].filter((id) => AWARD_IDS.includes(id)),
    fence: 'hedge',
    sound: saved.sound !== false,
  });
  return isFenceWon(state, saved.fence) ? { ...state, fence: saved.fence } : state;
}

/** Tells whether a level can be played: the first, the one after a finished level, and every finished level. */
export function isLevelOpen(state, index) {
  return index in LEVELS && (index === 0 || isFinished(state, index) || isFinished(state, index - 1));
}

/** Index of the first level still to finish, or null when all are finished. */
export function nextLevel(state) {
  const index = LEVELS.findIndex((_, position) => !isFinished(state, position));
  return index < 0 ? null : index;
}

function orNull(action) {
  try {
    return action();
  } catch {
    return null;
  }
}

/** Keeps the state and saves it at each change; with a missing or blocked storage the game goes on unsaved. */
export function createStore({ storage, onChange }) {
  let state = repairState(orNull(() => JSON.parse(storage.getItem(SAVE_KEY))));
  return {
    get: () => state,
    set(next) {
      state = next;
      orNull(() => storage.setItem(SAVE_KEY, JSON.stringify(state)));
      onChange?.(state);
    },
  };
}
