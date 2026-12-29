import { test } from 'node:test';
import assert from 'node:assert/strict';
import { READY_INTERVAL, STATE_INTERVAL, listCatalog, startEmbedded } from '../site/embed.js';
import { createState, createStore, repairState } from '../site/save.js';

const ORIGIN = 'https://city.example';
const OPENING = { state: null, sound: true, reducedMotion: false };

function createClock() {
  let now = 0;
  let lastId = 0;
  const waiting = new Map();
  return {
    waiting,
    setTimeout(callback, delay) {
      lastId += 1;
      waiting.set(lastId, { callback, time: now + delay });
      return lastId;
    },
    clearTimeout: (id) => waiting.delete(id),
    tick(delay) {
      now += delay;
      [...waiting].filter(([, { time }]) => time <= now).forEach(([id, { callback }]) => {
        waiting.delete(id);
        callback();
      });
    },
  };
}

function setUp({ opening, startGame } = {}) {
  const messages = [];
  const calls = [];
  const listeners = {};
  const clock = createClock();
  const host = { postMessage: (message, target) => messages.push({ ...structuredClone(message), target }) };
  const game = {};
  startEmbedded({
    host,
    origin: ORIGIN,
    listen: (type, listener) => { listeners[type] = listener; },
    catalog: listCatalog(),
    timers: clock,
    startGame: startGame ?? (({ state, onChange, onExit, ...settings }) => {
      const store = createStore({ storage: null, onChange });
      store.set(repairState(state));
      calls.push(['start', settings]);
      Object.assign(game, { store, exit: onExit });
      return { getState: store.get, press: (key) => calls.push(['key', key]), pause: (on) => calls.push(['pause', on]) };
    }),
  });
  const receive = (type, content = {}, envelope = {}) => listeners.message({
    origin: ORIGIN, source: host, data: { type: `top-parking:${type}`, version: 1, ...content }, ...envelope,
  });
  if (opening) {
    receive('open', opening);
    messages.length = 0;
    calls.length = 0;
  }
  const addMoves = (moves) => game.store.set({ ...game.store.get(), moves });
  return { messages, calls, clock, game, receive, addMoves, leavePage: () => listeners.pagehide() };
}

test('ready repeats every 500 ms until open', () => {
  const { messages, clock, calls, receive } = setUp();
  assert.equal(messages.length, 1);
  clock.tick(READY_INTERVAL - 1);
  assert.equal(messages.length, 1);
  clock.tick(1);
  assert.equal(messages.length, 2);
  messages.forEach(({ type, version, target, catalog }) => {
    assert.deepEqual([type, version, target], ['top-parking:ready', 1, ORIGIN]);
    const { levels, vehicles, awards, fences } = catalog;
    assert.deepEqual([levels, vehicles, awards, fences].map((codes) => new Set(codes).size), [30, 17, 24, 5]);
  });
  receive('open', { ...OPENING, sound: false, reducedMotion: true });
  clock.tick(READY_INTERVAL * 3);
  assert.equal(messages.length, 2);
  assert.deepEqual(calls, [['start', { sound: false, reducedMotion: true }]]);
});

test('state is sent at most every 400 ms', () => {
  const { messages, clock, addMoves } = setUp({ opening: OPENING });
  [1, 2, 3].forEach(addMoves);
  clock.tick(STATE_INTERVAL - 1);
  assert.equal(messages.length, 0);
  clock.tick(1);
  assert.deepEqual(messages.map(({ type, state }) => [type, state.moves]), [['top-parking:state', 3]]);
  clock.tick(STATE_INTERVAL * 2);
  assert.equal(messages.length, 1);
  addMoves(4);
  clock.tick(STATE_INTERVAL);
  assert.deepEqual(messages.map(({ state }) => state.moves), [3, 4]);
});

test('close sends the final state once', () => {
  const closings = [({ receive }) => receive('close'), ({ game }) => game.exit(), ({ receive }) => { receive('pause', { on: true }); receive('close'); }];
  closings.forEach((close) => {
    const session = setUp({ opening: OPENING });
    const { messages, calls, clock, addMoves, receive, leavePage } = session;
    addMoves(7);
    close(session);
    close(session);
    addMoves(8);
    receive('open', OPENING);
    receive('key', { key: 'a', down: true });
    receive('close', { version: 2 });
    leavePage();
    clock.tick(STATE_INTERVAL * 2);
    assert.deepEqual(messages.map(({ type, state }) => [type, state.moves]), [['top-parking:close', 7]]);
    assert.deepEqual(calls, [['pause', true]]);
  });
});

test('a page that goes away sends its last state', () => {
  const { messages, clock, addMoves, leavePage } = setUp({ opening: OPENING });
  addMoves(5);
  leavePage();
  clock.tick(STATE_INTERVAL * 2);
  assert.deepEqual(messages.map(({ type, state }) => [type, state.moves]), [['top-parking:state', 5]]);
  const early = setUp();
  early.leavePage();
  assert.deepEqual(early.messages.map(({ type }) => type), ['top-parking:ready']);
});

test('wrong version, open and state report their code', (t) => {
  t.mock.method(console, 'error', () => {});
  const lastError = ({ messages }) => [messages.at(-1).type, messages.at(-1).code];
  [2, '1', undefined, null].forEach((version) => {
    const session = setUp();
    session.receive('open', { ...OPENING, version });
    assert.deepEqual(lastError(session), ['top-parking:error', 'version']);
    assert.deepEqual(session.calls, []);
  });
  [undefined, 3, 'state', true, [], new Date(), new Map()].forEach((state) => {
    const session = setUp();
    session.receive('open', { ...OPENING, state });
    assert.deepEqual(lastError(session), ['top-parking:error', 'open']);
    assert.deepEqual(session.calls, []);
    session.receive('open', OPENING);
    assert.equal(session.calls.length, 1);
  });
  const broken = setUp({ startGame: () => { throw new Error('broken'); } });
  broken.receive('open', OPENING);
  assert.deepEqual(lastError(broken), ['top-parking:error', 'state']);
});

test('a damaged state is repaired and is no error', () => {
  const damaged = JSON.parse('{"__proto__":{"moves":5},"levels":{"__proto__":{"alone":true},"constructor":{}},"rides":{"bus":1e999,"cow":-3},"moves":"<img>","won":[{},"__proto__"],"fence":"__proto__"}');
  const { messages, game, receive } = setUp();
  receive('open', { ...OPENING, state: damaged });
  assert.deepEqual(messages.map(({ type }) => type), ['top-parking:ready']);
  assert.deepEqual(game.store.get(), { ...createState(), rides: { bus: 0, cow: 0 } });
  assert.equal({}.alone, undefined);
});

test('the sound of the city leaves the saved choice alone', () => {
  const { receive, game, clock, messages } = setUp();
  receive('open', { ...OPENING, state: { ...createState(), sound: false }, sound: true });
  assert.equal(game.store.get().sound, false);
  clock.tick(STATE_INTERVAL);
  assert.equal(messages.length, 1);
});

test('messages from another origin or window are ignored', () => {
  const { messages, calls, receive } = setUp();
  const envelopes = [
    { origin: 'https://other.example' }, { origin: 'null' }, { source: {} }, { source: null },
    ...[null, undefined, 'top-parking:open', 7, {}, { type: 5 }, { type: 'top-pet:open', version: 1, ...OPENING }, { type: 'top-parking:constructor', version: 1 }].map((data) => ({ data })),
  ];
  envelopes.forEach((envelope) => receive('open', OPENING, envelope));
  assert.equal(messages.length, 1);
  assert.deepEqual(calls, []);
});

test('a second open and an early key are ignored', () => {
  const { messages, calls, game, receive } = setUp();
  ['key', 'pause', 'close'].forEach((type) => receive(type, { key: 'a', down: true, on: true }));
  receive('open', { ...OPENING, state: { ...createState(), moves: 9 } });
  receive('open', OPENING);
  assert.deepEqual(calls.map(([name]) => name), ['start']);
  assert.equal(game.store.get().moves, 9);
  assert.equal(messages.length, 1);
});

test('localStorage is never read or written', (t) => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  });
  const storage = new Proxy({}, { get: () => assert.fail('read'), set: () => assert.fail('written') });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => storage });
  const { messages, clock, addMoves, receive } = setUp({ opening: OPENING });
  addMoves(2);
  clock.tick(STATE_INTERVAL);
  receive('close');
  assert.deepEqual(messages.map(({ state }) => state.moves), [2, 2]);
});

test('paused game ignores keys', () => {
  const { calls, receive } = setUp({ opening: OPENING });
  receive('key', { key: 'ArrowUp', down: true });
  receive('pause', { on: true });
  receive('pause', { on: true });
  ['a', 'ArrowUp'].forEach((key) => receive('key', { key, down: true }));
  ['false', 0, null, undefined].forEach((on) => receive('pause', { on }));
  receive('pause', { on: false });
  receive('key', { key: 'b', down: true });
  assert.deepEqual(calls, [['key', 'ArrowUp'], ['pause', true], ['pause', false], ['key', 'b']]);
});

test('only the keys of the console work, when they go down', () => {
  const { calls, receive } = setUp({ opening: OPENING });
  [['Enter', true], ['A', true], [['a'], true], [undefined, true], ['a', false], ['a', 1], ['a', true]].forEach(([key, down]) => receive('key', { key, down }));
  assert.deepEqual(calls, [['key', 'a']]);
});
