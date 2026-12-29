import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSticker } from '../site/art/stickers.js';
import { PAGES } from '../site/awards.js';
import { COUNTED_KINDS } from '../site/rules.js';
import { createState } from '../site/save.js';
import { albumHtml } from '../site/screens/album.js';
import { ANNOUNCEMENT_TIME, createAnnouncer } from '../site/screens/announcer.js';

const countOf = (html, text) => html.split(text).length - 1;
const vehiclesDone = { ...createState(), rides: Object.fromEntries(PAGES[0].awards.map(({ id }) => [id, 99])) };

test('album shows progress and locked fences', () => {
  const html = albumHtml({ ...createState(), rides: { ambulance: 20, bus: 3 } }, 0);
  assert.match(html, /1 di 6/);
  assert.match(html, /Vinta! Fai uscire 20 ambulanze/);
  assert.match(html, /Porta 10 autobus alla fermata: 3\u00a0di\u00a010/);
  assert.equal(countOf(html, 'class="is-won"'), 1);
  assert.match(html, /Completa la pagina per vincere il recinto/);
  assert.doesNotMatch(html, /data-fence/);
});

test('every page shows its six awards and marks its own tab', () => {
  PAGES.forEach(({ name, awards }, index) => {
    const html = albumHtml(createState(), index);
    awards.forEach(({ title }) => assert.ok(html.includes(title), title));
    assert.equal(countOf(html, 'aria-pressed="true"'), 1);
    assert.ok(html.includes(`<button type="button" data-page="${index}" aria-pressed="true">${name}</button>`));
  });
});

test('a fence won can be used, and the hedge put back', () => {
  assert.match(albumHtml(vehiclesDone, 0), /data-fence="tires">Usalo</);
  const used = albumHtml({ ...vehiclesDone, fence: 'tires' }, 0);
  assert.match(used, /data-fence="hedge">Torna alla siepe</);
  assert.match(used, /È intorno al parcheggio/);
});

test('every award has a sticker', () => {
  const ids = [...PAGES.flatMap(({ awards }) => awards.map(({ id }) => id)), ...COUNTED_KINDS];
  ids.forEach((id) => {
    const drawing = drawSticker(id);
    assert.match(drawing, /^<svg[\s\S]+<\/svg>$/, id);
    assert.doesNotMatch(drawing, /undefined|NaN/, id);
  });
  assert.throws(() => drawSticker('unknown'));
});

function setUpAnnouncer(context) {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const shown = [];
  return { shown, announcer: createAnnouncer({ show: (announcements) => shown.push(announcements) }), pass: (time) => context.mock.timers.tick(time) };
}

test('announcements follow one another and the last one stays', (context) => {
  const { shown, announcer, pass } = setUpAnnouncer(context);
  announcer.add([]);
  assert.deepEqual(shown, []);
  announcer.add(['one', 'two']);
  announcer.add(['three']);
  assert.deepEqual(shown, [['one']]);
  pass(ANNOUNCEMENT_TIME);
  pass(ANNOUNCEMENT_TIME);
  pass(ANNOUNCEMENT_TIME * 5);
  assert.deepEqual(shown, [['one'], ['two'], ['three']]);
});

test('announcements wait while the screen is hidden and go away when dismissed', (context) => {
  const { shown, announcer, pass } = setUpAnnouncer(context);
  announcer.add(['one', 'two']);
  announcer.pause();
  pass(ANNOUNCEMENT_TIME * 2);
  assert.deepEqual(shown, [['one']]);
  announcer.resume();
  pass(ANNOUNCEMENT_TIME);
  assert.deepEqual(shown, [['one'], ['one'], ['two']]);
  announcer.dismiss();
  pass(ANNOUNCEMENT_TIME * 2);
  assert.deepEqual(shown.slice(3), [[]]);
});

test('announcements shown together stay until dismissed, then follow one another again', (context) => {
  const { shown, announcer, pass } = setUpAnnouncer(context);
  announcer.add(['one', 'two', 'three']);
  pass(ANNOUNCEMENT_TIME);
  announcer.showAll();
  pass(ANNOUNCEMENT_TIME * 5);
  announcer.pause();
  announcer.resume();
  assert.deepEqual(shown, [['one'], ['two'], ['two', 'three'], ['two', 'three']]);
  announcer.dismiss();
  announcer.add(['four', 'five']);
  pass(ANNOUNCEMENT_TIME);
  assert.deepEqual(shown.slice(4), [[], ['four'], ['five']]);
});
