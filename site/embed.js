import { FENCES } from './art/fences.js';
import { PAGES } from './awards.js';
import { LEVELS } from './levels.js';
import { COUNTED_KINDS } from './rules.js';

/** Version of the messages exchanged with the host game. */
export const PROTOCOL_VERSION = 1;
/** Time between two `ready` messages, until the host game answers. */
export const READY_INTERVAL = 500;
/** Shortest time between two `state` messages. */
export const STATE_INTERVAL = 400;

const PREFIX = 'top-parking:';
const KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'a', 'b']);

const isPlainObject = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;

/** The codes the host game may meet in a state: levels, vehicles, awards and fences. */
export const listCatalog = () => ({
  levels: LEVELS.map(({ id }) => id),
  vehicles: [...COUNTED_KINDS],
  awards: PAGES.flatMap(({ awards }) => awards.map(({ id }) => id)),
  fences: Object.keys(FENCES),
});

/**
 * Talks with the host game: says it is ready, starts the game with the state received, sends back every change.
 * `host` is the window of the host game, `origin` the only one accepted, `listen(type, listener)` listens to this window,
 * `timers` holds `setTimeout` and `clearTimeout`.
 * `startGame({ state, sound, reducedMotion, onChange, onExit })` gives `{ getState(), press(key), pause(on) }`.
 */
export function startEmbedded({ host, origin, listen, catalog, startGame, timers }) {
  let phase = 'waiting';
  let game = null;
  let isPaused = false;
  let readyTimer = null;
  let stateTimer = null;

  const send = (type, content) => host.postMessage({ type: PREFIX + type, version: PROTOCOL_VERSION, ...content }, origin);

  const sendReady = () => {
    send('ready', { catalog });
    readyTimer = timers.setTimeout(sendReady, READY_INTERVAL);
  };

  const sendState = () => {
    timers.clearTimeout(stateTimer);
    stateTimer = null;
    send('state', { state: game.getState() });
  };

  const onChange = () => {
    if (phase === 'open' && stateTimer === null) stateTimer = timers.setTimeout(sendState, STATE_INTERVAL);
  };

  const pause = ({ on }) => {
    if (phase !== 'open' || typeof on !== 'boolean' || on === isPaused) return;
    isPaused = on;
    game.pause(on);
  };

  const close = () => {
    if (phase !== 'open') return;
    pause({ on: true });
    phase = 'closed';
    timers.clearTimeout(stateTimer);
    send('close', { state: game.getState() });
  };

  const open = ({ state, sound, reducedMotion }) => {
    if (phase !== 'waiting') return;
    timers.clearTimeout(readyTimer);
    if (state !== null && !isPlainObject(state)) {
      send('error', { code: 'open' });
      return;
    }
    try {
      game = startGame({ state, sound: sound !== false, reducedMotion: reducedMotion === true, onChange, onExit: close });
      phase = 'open';
    } catch (error) {
      phase = 'closed';
      console.error(error);
      send('error', { code: 'state' });
    }
  };

  const press = ({ key, down }) => {
    if (phase === 'open' && !isPaused && down === true && KEYS.has(key)) game.press(key);
  };

  const handlers = new Map([['open', open], ['key', press], ['pause', pause], ['close', close]]);

  sendReady();
  listen('message', ({ origin: sender, source, data }) => {
    if (phase === 'closed' || sender !== origin || source !== host) return;
    if (typeof data?.type !== 'string' || !data.type.startsWith(PREFIX)) return;
    const handle = handlers.get(data.type.slice(PREFIX.length));
    if (!handle) return;
    if (data.version === PROTOCOL_VERSION) handle(data);
    else send('error', { code: 'version' });
  });
  listen('pagehide', () => {
    if (phase === 'open') sendState();
  });
}
