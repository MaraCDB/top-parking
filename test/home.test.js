import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, createStore } from '../site/save.js';
import { createHomeScreen } from '../site/screens/home.js';

beforeEach(() => { globalThis.ResizeObserver = class { observe() {} }; });
afterEach(() => { delete globalThis.ResizeObserver; });

function openHome(mode) {
  const page = { focused: null };
  const createElement = (hidden = false) => Object.assign(new EventTarget(), { hidden, inert: false, focus() { page.focused = this; } });
  const elements = {
    '#scene': createElement(), '#play': createElement(), '#leave': createElement(true), '#ask-reset': createElement(true),
    '#reset': createElement(true), '#keep-game': createElement(), '#confirm-reset': createElement(),
  };
  const root = { children: Object.values(elements), querySelector: (selector) => elements[selector] };
  const store = createStore({ storage: null });
  createHomeScreen({ root, store, mode, onPlay() {}, onExit() {}, onBox() {} });
  return { page, store, elements, click: (selector) => elements[selector].dispatchEvent(new Event('click')) };
}

test('starting again is offered from the first visit, except inside another game', () => {
  const isOffered = (mode) => !openHome(mode).elements['#ask-reset'].hidden;
  assert.deepEqual(['page', 'console', 'embedded'].map(isOffered), [true, true, false]);
});

test('starting again erases the game and keeps the button', () => {
  const { page, store, elements, click } = openHome('page');
  store.set({ ...createState(), moves: 12, sound: false });
  click('#ask-reset');
  click('#confirm-reset');
  assert.deepEqual(store.get(), { ...createState(), sound: false });
  assert.equal(elements['#ask-reset'].hidden, false);
  assert.equal(page.focused, elements['#play']);
});
