import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createResetBox } from '../site/screens/reset-box.js';

function setUp() {
  const page = { focused: null, resets: 0, toggles: [] };
  const createElement = (hidden = false) => Object.assign(new EventTarget(), { hidden, inert: false, focus() { page.focused = this; } });
  const [play, ask, layer, keep, confirm] = [createElement(), createElement(true), createElement(true), createElement(), createElement()];
  const elements = { '#ask-reset': ask, '#reset': layer, '#keep-game': keep, '#confirm-reset': confirm };
  const root = { children: [play, ask, layer], querySelector: (selector) => elements[selector] };
  const box = createResetBox({ root, onReset() { page.resets += 1; }, onToggle() { page.toggles.push(!layer.hidden); } });
  const click = (element) => element.dispatchEvent(new Event('click'));
  const press = (key, target) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
    Object.defineProperty(event, 'target', { value: target });
    layer.dispatchEvent(event);
  };
  return { page, box, play, ask, layer, keep, confirm, click, press };
}

test('the button is there only when offered', () => {
  const { box, ask } = setUp();
  assert.equal(ask.hidden, true);
  box.setOffered(true);
  assert.equal(ask.hidden, false);
});

test('the box opens on the safe answer and keeps the focus inside', () => {
  const { page, box, play, ask, layer, keep, confirm, click, press } = setUp();
  click(ask);
  assert.equal(box.isOpen, true);
  assert.equal(page.focused, keep);
  assert.deepEqual([play.inert, ask.inert, layer.inert], [true, true, false]);
  press('Tab', keep);
  assert.equal(page.focused, confirm);
  press('Tab', confirm);
  assert.equal(page.focused, keep);
});

test('no and Escape change nothing and go back to the button', () => {
  const answers = [({ click, keep }) => click(keep), ({ press, keep }) => press('Escape', keep)];
  answers.forEach((answer) => {
    const parts = setUp();
    parts.click(parts.ask);
    answer(parts);
    assert.equal(parts.box.isOpen, false);
    assert.equal(parts.page.focused, parts.ask);
    assert.equal(parts.page.resets, 0);
    assert.equal(parts.play.inert, false);
  });
});

test('yes starts again once and frees the screen', () => {
  const { page, box, play, ask, confirm, click } = setUp();
  click(ask);
  click(confirm);
  assert.equal(page.resets, 1);
  assert.deepEqual(page.toggles, [true, false]);
  assert.equal(box.isOpen, false);
  assert.equal(play.inert, false);
});
