import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createControls, nextFocus } from '../site/controls.js';

const square = (x, y, width = 50, height = 50) => ({ x, y, width, height });

class FakeElement extends EventTarget {
  constructor(page, kind, rectangle) {
    super();
    const classes = new Set();
    this.page = page;
    this.kind = kind;
    this.rectangle = rectangle;
    this.attributes = {};
    this.isConnected = true;
    this.isInert = false;
    this.clicks = 0;
    this.classList = { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name) };
  }

  getAttribute(name) { return this.attributes[name] ?? null; }
  getBoundingClientRect() { return this.rectangle; }
  getClientRects() { return [this.rectangle]; }
  closest() { return this.isInert ? this : null; }
  matches(selector) { return selector === '.vehicle' ? this.kind === 'vehicle' : !selector.startsWith('#play') || this.kind === 'vehicle'; }
  scrollIntoView() {}
  click() { this.clicks += 1; }
  focus() {
    this.page.activeElement = this;
    this.page.dispatchEvent(new Event('focusin'));
  }
}

function setUp() {
  const page = Object.assign(new EventTarget(), { activeElement: null });
  const button = new FakeElement(page, 'button', square(0, 0));
  const vehicle = new FakeElement(page, 'vehicle', square(0, 100));
  const far = new FakeElement(page, 'vehicle', square(100, 100));
  const elements = [button, vehicle, far];
  page.querySelectorAll = () => elements.filter((element) => element.getAttribute('tabindex') !== '-1');
  const moves = [];
  vehicle.addEventListener('keydown', ({ key }) => moves.push(key));
  let backs = 0;
  const controls = createControls({ root: page, goBack: () => { backs += 1; } });
  return { page, button, vehicle, far, elements, moves, controls, readBacks: () => backs };
}

const scrolls = [];
globalThis.scrollBy = (...distances) => scrolls.push(distances);
globalThis.KeyboardEvent ??= class extends Event {
  constructor(type, { key, ...options }) {
    super(type, options);
    this.key = key;
  }
};

test('the focus goes to the nearest target that way', () => {
  const targets = [square(0, 0), square(100, 10), square(200, 0), square(0, 100)];
  assert.equal(nextFocus(0, targets, 'ArrowRight'), 1);
  assert.equal(nextFocus(2, targets, 'ArrowLeft'), 1);
  assert.equal(nextFocus(0, targets, 'ArrowDown'), 3);
  assert.equal(nextFocus(3, targets, 'ArrowUp'), 0);
  assert.equal(nextFocus(0, targets, 'ArrowUp'), 0);
  assert.equal(nextFocus(-1, targets, 'ArrowUp'), 0);
  assert.equal(nextFocus(-1, [], 'ArrowUp'), -1);
});

test('a long target that sticks out is reached even when its center is not ahead', () => {
  assert.equal(nextFocus(0, [square(100, 0), square(0, 60, 260)], 'ArrowRight'), 1);
});

test('controls carry a vehicle', () => {
  const { page, vehicle, moves, controls, readBacks } = setUp();
  controls.press('ArrowRight');
  assert.equal(page.activeElement, vehicle);
  assert.ok(vehicle.classList.contains('is-chosen'));
  controls.press('a');
  assert.ok(vehicle.classList.contains('is-carried'));
  controls.press('ArrowRight');
  controls.press('ArrowUp');
  assert.deepEqual(moves, ['ArrowRight', 'ArrowUp']);
  assert.equal(page.activeElement, vehicle);
  controls.press('b');
  assert.ok(!vehicle.classList.contains('is-carried'));
  assert.equal(readBacks(), 0);
  controls.press('b');
  assert.equal(readBacks(), 1);
});

test('A tells once that a vehicle is taken, not at every step', () => {
  const { button, vehicle, controls } = setUp();
  let takes = 0;
  [button, vehicle].forEach((element) => element.addEventListener('take', () => { takes += 1; }));
  vehicle.focus();
  ['a', 'ArrowRight', 'ArrowUp', 'a'].forEach(controls.press);
  assert.equal(takes, 1);
  button.focus();
  controls.press('a');
  assert.equal(takes, 1);
});

test('A leaves the vehicle too, and then the cross chooses again', () => {
  const { page, vehicle, far, moves, controls } = setUp();
  vehicle.focus();
  ['a', 'a', 'ArrowRight'].forEach(controls.press);
  assert.deepEqual(moves, []);
  assert.equal(page.activeElement, far);
  assert.ok(far.classList.contains('is-chosen'));
  assert.ok(!vehicle.classList.contains('is-chosen'));
});

test('a vehicle that drives out is left by the next key, and B does not go back', () => {
  const { page, vehicle, far, moves, controls, readBacks } = setUp();
  vehicle.focus();
  vehicle.addEventListener('keydown', () => { vehicle.attributes.tabindex = '-1'; });
  ['a', 'ArrowRight', 'b'].forEach(controls.press);
  assert.ok(!vehicle.classList.contains('is-carried'));
  assert.equal(readBacks(), 0);
  vehicle.attributes.tabindex = '0';
  vehicle.focus();
  ['a', 'ArrowRight', 'ArrowRight'].forEach(controls.press);
  assert.deepEqual(moves, ['ArrowRight', 'ArrowRight']);
  assert.equal(page.activeElement, far);
});

test('A presses the chosen button', () => {
  const { button, controls } = setUp();
  button.focus();
  controls.press('a');
  assert.equal(button.clicks, 1);
});

test('disabled and covered targets are skipped, except the disabled one already chosen', () => {
  const { page, button, vehicle, far, controls } = setUp();
  vehicle.focus();
  button.attributes['aria-disabled'] = 'true';
  far.isInert = true;
  ['ArrowUp', 'ArrowRight'].forEach(controls.press);
  assert.equal(page.activeElement, vehicle);
  button.focus();
  controls.press('ArrowDown');
  assert.equal(page.activeElement, vehicle);
});

test('the page scrolls when nothing lies that way', () => {
  const { vehicle, controls } = setUp();
  vehicle.focus();
  scrolls.length = 0;
  controls.press('ArrowDown');
  assert.deepEqual(scrolls, [[0, 90]]);
});

test('touching the screen leaves the vehicle and hides the mark', () => {
  const { page, vehicle, controls } = setUp();
  vehicle.focus();
  controls.press('a');
  page.dispatchEvent(new Event('pointerdown'));
  assert.ok(!vehicle.classList.contains('is-carried'));
  assert.ok(!vehicle.classList.contains('is-chosen'));
});
