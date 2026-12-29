import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { TOP_PARKING_PROTOCOL, isTopParkingState, openTopParking } from '../integrazione/top-parking-bridge.ts';
import { PROTOCOL_VERSION, listCatalog, startEmbedded } from '../site/embed.js';
import { createState } from '../site/save.js';

const ORIGIN = 'https://city.example';
const SAVED = { ...createState(), moves: 7 };
const PLAYED = { ...createState(), moves: 8, levels: { p001: { alone: true, exact: false } } };

beforeEach((context) => context.mock.timers.enable({ apis: ['setTimeout'] }));

function setUp(context, { state = SAVED, onError = () => {}, onState = () => {} } = {}) {
  const listeners = new Set();
  const sent = [];
  const events = [];
  const gameWindow = { postMessage: (message, target) => sent.push({ ...structuredClone(message), target }) };
  const frame = {
    style: {},
    contentWindow: null,
    focus: () => events.push(['focus']),
    remove: () => { frame.contentWindow = null; events.push(['remove']); },
  };
  const browser = {
    document: { createElement: () => frame },
    location: { origin: ORIGIN },
    addEventListener: (_, listener) => listeners.add(listener),
    removeEventListener: (_, listener) => listeners.delete(listener),
  };
  Object.entries(browser).forEach(([name, value]) => { globalThis[name] = value; });
  context.after(() => Object.keys(browser).forEach((name) => { delete globalThis[name]; }));

  const deliver = (event) => [...listeners].forEach((listener) => listener({ origin: ORIGIN, source: gameWindow, ...event }));
  const receive = (type, content = {}, event = {}) => deliver({ data: { type: `top-parking:${type}`, version: 1, ...content }, ...event });
  const handle = openTopParking({
    container: { append: (element) => { element.contentWindow = gameWindow; } },
    url: '/top-parking/index.html',
    state,
    sound: false,
    reducedMotion: true,
    onState: (value) => { events.push(['state', value]); onState(); },
    onClose: (value) => events.push(['close', value]),
    onError: (code) => { events.push(['error', code]); onError(); },
  });
  const tick = (delay) => context.mock.timers.tick(delay);
  return { frame, gameWindow, listeners, sent, events, deliver, receive, handle, tick };
}

const listCloses = ({ events }) => events.filter(([name]) => name === 'close');

function assertClosedForGood(bridge) {
  bridge.receive('close', { state: PLAYED });
  bridge.receive('error', { code: 'state' });
  bridge.handle.close();
  bridge.tick(60_000);
  assert.equal(listCloses(bridge).length, 1);
  assert.equal(bridge.listeners.size, 0);
  assert.equal(bridge.frame.contentWindow, null);
}

test('bridge answers ready with open', (context) => {
  const { frame, sent, events, receive } = setUp(context);
  assert.equal(frame.src, '/top-parking/index.html#incorporato');
  assert.deepEqual(sent, []);
  receive('ready', { catalog: listCatalog() });
  receive('ready', { catalog: listCatalog() });
  assert.deepEqual(sent, [{ type: 'top-parking:open', version: 1, state: SAVED, sound: false, reducedMotion: true, target: ORIGIN }]);
  assert.deepEqual(events, [['focus']]);
});

test('bridge sends keys, pause and close to the game', (context) => {
  const { sent, receive, handle } = setUp(context);
  receive('ready');
  handle.key('ArrowUp', true);
  handle.key('a', false);
  handle.pause(true);
  handle.pause(false);
  handle.close();
  assert.deepEqual(sent.slice(1), [
    { type: 'top-parking:key', version: 1, key: 'ArrowUp', down: true, target: ORIGIN },
    { type: 'top-parking:key', version: 1, key: 'a', down: false, target: ORIGIN },
    { type: 'top-parking:pause', version: 1, on: true, target: ORIGIN },
    { type: 'top-parking:pause', version: 1, on: false, target: ORIGIN },
    { type: 'top-parking:close', version: 1, target: ORIGIN },
  ]);
});

test('bridge repeats after open a pause asked while the game was starting', (context) => {
  const { sent, receive, handle } = setUp(context);
  handle.pause(true);
  receive('ready');
  assert.deepEqual(sent.slice(1).map(({ type, on }) => [type, on]), [['top-parking:open', undefined], ['top-parking:pause', true]]);
});

test('bridge keeps every good state and gives the last one at the end', (context) => {
  const bridge = setUp(context);
  bridge.receive('ready');
  bridge.receive('state', { state: SAVED });
  bridge.receive('state', { state: { levels: [] } });
  bridge.receive('close', { state: PLAYED });
  assert.deepEqual(bridge.events, [['focus'], ['state', SAVED], ['state', PLAYED], ['remove'], ['close', PLAYED]]);
  assertClosedForGood(bridge);
});

test('bridge closes once, also after an error or a timeout', (context) => {
  const refused = setUp(context);
  refused.receive('ready');
  refused.receive('error', { code: 'open' });
  assert.deepEqual(refused.events.slice(1), [['error', 'open'], ['remove'], ['close', SAVED]]);
  assertClosedForGood(refused);

  const absent = setUp(context);
  absent.tick(14_999);
  assert.deepEqual(absent.events, []);
  absent.tick(1);
  assert.deepEqual(absent.events, [['error', 'timeout'], ['remove'], ['close', SAVED]]);
  assertClosedForGood(absent);

  const slow = setUp(context);
  slow.receive('ready');
  slow.tick(60_000);
  assert.deepEqual(listCloses(slow), []);
  slow.handle.close();
  slow.handle.close();
  slow.tick(999);
  assert.deepEqual(listCloses(slow), []);
  slow.tick(1);
  assert.deepEqual(listCloses(slow), [['close', SAVED]]);
  assertClosedForGood(slow);
});

test('bridge does not open a game closed while it was starting', (context) => {
  const bridge = setUp(context, { state: null });
  bridge.tick(14_500);
  bridge.handle.close();
  bridge.receive('ready');
  bridge.tick(1000);
  assert.deepEqual(bridge.sent.map(({ type }) => type), ['top-parking:close']);
  assert.deepEqual(bridge.events, [['remove'], ['close', null]]);
  assertClosedForGood(bridge);
});

test('bridge closes once also when the host fails', (context) => {
  const fail = () => { throw new Error('host'); };
  const unsaved = setUp(context, { onState: fail });
  unsaved.receive('ready');
  assert.throws(() => unsaved.receive('close', { state: PLAYED }), /host/);
  assert.deepEqual(listCloses(unsaved), [['close', PLAYED]]);
  assertClosedForGood(unsaved);

  const refused = setUp(context, { onError: fail });
  assert.throws(() => refused.receive('error', { code: 'state' }), /host/);
  assertClosedForGood(refused);
});

test('bridge ignores other windows, origins, versions and prefixes', (context) => {
  const { sent, events, deliver, receive } = setUp(context);
  const receiveAll = (content, event) => ['ready', 'state', 'error', 'close'].forEach((type) => receive(type, { state: PLAYED, code: 'state', ...content }, event));
  receiveAll({}, { source: {} });
  receiveAll({}, { origin: 'https://other.example' });
  receiveAll({ version: 2 });
  receiveAll({ version: undefined });
  [null, 'top-parking:close', 4, {}, { version: 1 }, { type: 'flower-shop:close', version: 1 }, { type: 'top-parking:unknown', version: 1 }].forEach((data) => deliver({ data }));
  assert.deepEqual([sent, events], [[], []]);
});

test('a state needs the finished levels as an object and the awards as a list', () => {
  assert.ok(isTopParkingState(createState()));
  assert.ok(isTopParkingState({ levels: {}, won: [], later: 1 }));
  [null, undefined, 'state', 3, [], {}, { levels: {} }, { won: [] }, { levels: [], won: [] }, { levels: null, won: [] }, { levels: {}, won: {} }]
    .forEach((value) => assert.equal(isTopParkingState(value), false, JSON.stringify(value)));
});

test('bridge and game understand each other', (context) => {
  const { gameWindow, sent, events, deliver, handle, tick } = setUp(context);
  const host = { postMessage: (data) => setTimeout(() => deliver({ data }), 0) };
  const calls = [];
  let hearHost;
  let change;
  gameWindow.postMessage = (data, target) => {
    sent.push(data);
    hearHost({ origin: target, source: host, data });
  };
  startEmbedded({
    host,
    origin: ORIGIN,
    listen: (type, listener) => { if (type === 'message') hearHost = listener; },
    catalog: listCatalog(),
    timers: { setTimeout: (...details) => setTimeout(...details), clearTimeout: (id) => clearTimeout(id) },
    startGame({ state, sound, reducedMotion, onChange }) {
      calls.push(['start', state, sound, reducedMotion]);
      change = onChange;
      return { getState: () => PLAYED, press: (key) => calls.push(['press', key]), pause: (on) => calls.push(['pause', on]) };
    },
  });
  tick(500);
  handle.key('a', true);
  handle.pause(true);
  handle.pause(false);
  change();
  tick(400);
  handle.close();
  tick(1);
  assert.equal(TOP_PARKING_PROTOCOL, PROTOCOL_VERSION);
  assert.deepEqual(calls, [['start', SAVED, false, true], ['press', 'a'], ['pause', true], ['pause', false], ['pause', true]]);
  assert.deepEqual(events, [['focus'], ['state', PLAYED], ['state', PLAYED], ['remove'], ['close', PLAYED]]);
});
