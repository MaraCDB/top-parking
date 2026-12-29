import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOUNDS, createSounds, soundOf } from '../site/sounds.js';

const settle = () => new Promise((resolve) => { setImmediate(resolve); });
const LIMITS = { win: 2, leave: 2, bell: 1.5 };

function fakeParam() {
  const check = (value, time) => assert.ok(Number.isFinite(value) && Number.isFinite(time));
  return { value: 0, setValueAtTime: check, linearRampToValueAtTime: check, exponentialRampToValueAtTime: (value, time) => { check(value, time); assert.ok(value > 0); } };
}

function fakeContext(state = 'suspended') {
  const sources = [];
  const node = (params = []) => ({ connect: (to) => to, disconnect() {}, ...Object.fromEntries(params.map((name) => [name, fakeParam()])) });
  const source = (params) => {
    const made = { ...node(params), start(time) { made.from = time; }, stop(time) { made.to = time; } };
    sources.push(made);
    return made;
  };
  const context = {
    state, sources, resumes: 0, currentTime: 0, sampleRate: 1000, destination: node(),
    async resume() { context.resumes += 1; context.state = 'running'; },
    async suspend() { context.state = 'suspended'; },
    createGain: () => node(['gain']),
    createBiquadFilter: () => node(['frequency', 'Q']),
    createDynamicsCompressor: () => node(['threshold', 'knee', 'ratio', 'attack', 'release']),
    createOscillator: () => source(['frequency', 'detune']),
    createBufferSource: () => source([]),
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
  };
  return context;
}

function start({ state, isOn = true } = {}) {
  const context = fakeContext(state);
  const made = { count: 0 };
  const createContext = () => { made.count += 1; return context; };
  return { context, made, sounds: createSounds({ createContext, isOn }) };
}

test('nothing plays before the first touch', () => {
  const { context, made, sounds } = start({ state: 'running' });
  sounds.play('pick');
  sounds.setOn(true);
  sounds.play('pick');
  assert.equal(made.count, 0);
  sounds.unlock();
  sounds.play('pick');
  assert.equal(made.count, 1);
  assert.ok(context.sources.length > 0);
});

test('the first touch already plays its sound', async () => {
  const { context, sounds } = start();
  context.resume = async () => { await settle(); context.state = 'running'; };
  sounds.unlock();
  sounds.play('pick');
  assert.equal(context.sources.length, 0);
  await settle();
  await settle();
  assert.ok(context.sources.length > 0);
});

test('a delay moves a sound later, also when the audio is still waking', async () => {
  const { context, sounds } = start({ state: 'running' });
  sounds.unlock();
  sounds.play('pick');
  sounds.play('pick', 2);
  assert.ok(Math.abs(context.sources[1].from - context.sources[0].from - 2) < 1e-9);

  const sleeping = start();
  sleeping.context.resume = async () => { await settle(); sleeping.context.state = 'running'; };
  sleeping.sounds.unlock();
  sleeping.sounds.play('pick');
  sleeping.sounds.play('pick');
  sleeping.sounds.play('pick', 1);
  await settle();
  await settle();
  assert.deepEqual(sleeping.context.sources.map(({ from }) => Math.floor(from)), [0, 1]);
});

test('muted game plays nothing', async () => {
  const { context, made, sounds } = start({ isOn: false });
  sounds.unlock();
  sounds.play('pick');
  await settle();
  assert.equal(made.count, 0);
  sounds.setOn(true);
  await settle();
  sounds.play('pick');
  const { length } = context.sources;
  assert.ok(length > 0);
  sounds.setOn(false);
  sounds.unlock();
  sounds.play('pick');
  await settle();
  assert.equal(context.state, 'suspended');
  assert.equal(context.sources.length, length);
});

test('a paused game plays nothing until it goes on', async () => {
  const { context, sounds } = start();
  sounds.unlock();
  await settle();
  sounds.pause(true);
  sounds.unlock();
  sounds.setOn(true);
  sounds.play('pick');
  await settle();
  assert.equal(context.state, 'suspended');
  assert.equal(context.sources.length, 0);
  sounds.pause(false);
  await settle();
  sounds.play('pick');
  assert.ok(context.sources.length > 0);
});

test('an interrupted context resumes at the next touch', async () => {
  for (const state of ['suspended', 'interrupted']) {
    const { context, sounds } = start();
    sounds.unlock();
    await settle();
    context.state = state;
    sounds.play('win');
    assert.equal(context.sources.length, 0, state);
    sounds.unlock();
    await settle();
    assert.equal(context.state, 'running');
    assert.equal(context.resumes, 2);
    assert.equal(context.sources.length, 0, `${state}: the missed sound does not come late`);
    sounds.play('pick');
    assert.ok(context.sources.length > 0, state);
  }
});

test('no audio support is harmless', async () => {
  const refuses = fakeContext();
  refuses.resume = async () => { throw new Error('not allowed'); };
  for (const createContext of [() => { throw new Error('no audio'); }, () => undefined, () => refuses]) {
    const sounds = createSounds({ createContext, isOn: true });
    sounds.unlock();
    sounds.play('pick');
    sounds.pause(true);
    sounds.pause(false);
    sounds.setOn(false);
    sounds.setOn(true);
    sounds.play('win');
    await settle();
  }
  assert.equal(refuses.sources.length, 0);
});

test('a sound that does not exist is ignored', () => {
  const { context, sounds } = start({ state: 'running' });
  sounds.unlock();
  ['toString', 'horn', undefined].forEach(sounds.play);
  assert.equal(context.sources.length, 0);
});

test('every sound starts and stops', () => {
  assert.deepEqual(SOUNDS, ['pick', 'drop', 'home', 'barrier', 'leave', 'win', 'sticker', 'cow', 'duck', 'bell']);
  for (const name of SOUNDS) {
    const { context, sounds } = start({ state: 'running' });
    sounds.unlock();
    sounds.play(name);
    assert.ok(context.sources.length > 0, name);
    const limit = LIMITS[name] ?? 1;
    context.sources.forEach(({ from, to }) => assert.ok(from >= 0 && to > from && to < limit, `${name} from ${from} to ${to}`));
  }
});

test('three vehicles have their own voice, the others share one', () => {
  assert.deepEqual(['cow', 'tub', 'bike', 'ambulance', 'toString'].map(soundOf), ['cow', 'duck', 'bell', 'pick', 'pick']);
});
