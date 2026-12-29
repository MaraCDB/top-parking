import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSoundEvents, followPage, setUpSoundSwitch } from '../site/game-sounds.js';
import { SAVE_KEY, createState, createStore, resetState } from '../site/save.js';
import { createSounds } from '../site/sounds.js';

function setUpEvents() {
  const clock = { time: 10 };
  const heard = [];
  const sounds = { play: (name, delay = 0) => heard.push([name, Number((clock.time + delay).toFixed(2))]) };
  return { clock, heard, onEvent: createSoundEvents({ sounds, now: () => clock.time }) };
}

test('each event has its sound, and a taken vehicle its voice', () => {
  const { clock, heard, onEvent } = setUpEvents();
  const events = [['pick', 'cow'], ['pick', 'tub'], ['pick', 'bike'], ['pick', 'bus'], ['home', 'bus'], ['barrier', 'fire'], ['leave', 'fire'], ['win'], ['sticker']];
  events.forEach(([name, kind]) => {
    clock.time += 5;
    onEvent(name, { kind });
  });
  assert.deepEqual(heard.map(([name]) => name), ['cow', 'duck', 'bell', 'pick', 'home', 'barrier', 'leave', 'win', 'sticker']);
  assert.deepEqual(heard.map(([, time]) => time), events.map((_, index) => 15 + index * 5));
});

test('sounds that come together wait for each other, in order', () => {
  const { heard, onEvent } = setUpEvents();
  ['home', 'barrier', 'leave', 'win', 'sticker'].forEach((name) => onEvent(name));
  assert.deepEqual(heard, [['home', 10], ['barrier', 10.45], ['leave', 11.1], ['win', 12.1], ['sticker', 13.6]]);
});

test('taking a vehicle never waits, and neither do the sounds of its move', () => {
  const { clock, heard, onEvent } = setUpEvents();
  ['win', 'pick', 'home'].forEach((name) => {
    clock.time += 0.2;
    onEvent(name);
  });
  assert.deepEqual(heard.slice(1), [['pick', 10.4], ['home', 10.6]]);
});

test('the page opens the audio at each touch and stops it while hidden', () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  const calls = [];
  followPage({ page, sounds: { unlock: () => calls.push('unlock'), pause: (on) => calls.push(on) } });
  ['click', 'pointerup', 'touchend', 'keydown', 'pointerdown'].forEach((name) => page.dispatchEvent(new Event(name)));
  assert.deepEqual(calls, ['unlock', 'unlock', 'unlock', 'unlock']);
  page.hidden = true;
  page.dispatchEvent(new Event('visibilitychange'));
  page.hidden = false;
  page.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(calls.slice(4), [true, false]);
});

function createButton() {
  const button = Object.assign(new EventTarget(), { label: null, isMuted: null });
  button.setAttribute = (_, value) => { button.label = value; };
  button.classList = { toggle: (_, isOn) => { button.isMuted = isOn; } };
  return button;
}

function setUpSwitch(state) {
  const saved = new Map([[SAVE_KEY, JSON.stringify(state)]]);
  const storage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  const store = createStore({ storage });
  const opened = [];
  const createContext = () => {
    opened.push('context');
    throw new Error('no audio');
  };
  const buttons = [createButton(), createButton()];
  const sounds = createSounds({ createContext, isOn: store.get().sound });
  setUpSoundSwitch({ buttons, store, sounds });
  return { buttons, store, sounds, opened, readSaved: () => JSON.parse(saved.get(SAVE_KEY)) };
}

const looks = (buttons) => buttons.map(({ label, isMuted }) => [label, isMuted]);
const ON = ['Suono acceso', false];
const OFF = ['Suono spento', true];

test('either speaker button changes both, saves the choice and keeps it when starting again', () => {
  const { buttons, store, readSaved } = setUpSwitch(createState());
  assert.deepEqual(looks(buttons), [ON, ON]);
  buttons[0].dispatchEvent(new Event('click'));
  assert.deepEqual(looks(buttons), [OFF, OFF]);
  assert.equal(readSaved().sound, false);
  store.set(resetState(store.get()));
  assert.equal(readSaved().sound, false);
  buttons[1].dispatchEvent(new Event('click'));
  assert.deepEqual(looks(buttons), [ON, ON]);
  assert.equal(readSaved().sound, true);
});

test('a game saved without sound stays silent until the button is pressed', () => {
  const { buttons, sounds, opened } = setUpSwitch({ ...createState(), sound: false });
  assert.deepEqual(looks(buttons), [OFF, OFF]);
  sounds.unlock();
  assert.equal(opened.length, 0);
  buttons[1].dispatchEvent(new Event('click'));
  assert.equal(opened.length, 1);
});

test('a held page stays silent when it is hidden and shown again', () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  const calls = [];
  const hold = followPage({ page, sounds: { unlock() {}, pause: (on) => calls.push(on) } });
  hold(true);
  page.dispatchEvent(new Event('visibilitychange'));
  hold(false);
  page.hidden = true;
  hold(false);
  assert.deepEqual(calls, [true, true, false, true]);
});
