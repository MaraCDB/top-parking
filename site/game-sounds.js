import { soundOf } from './sounds.js';

const UNLOCKING = ['click', 'pointerup', 'touchend', 'keydown'];
const ROOM = { home: 0.45, barrier: 0.65, leave: 1, win: 1.5, sticker: 0.5 };

/**
 * Turns the events of the game into sounds. `now` gives the time in seconds.
 * Taking a vehicle sounds at once; everything else waits for the sound before it, so that each one is heard.
 */
export function createSoundEvents({ sounds, now = () => performance.now() / 1000 }) {
  let freeAt = 0;

  return (name, { kind } = {}) => {
    const time = now();
    if (name === 'pick') {
      freeAt = time;
      sounds.play(soundOf(kind));
      return;
    }
    const start = Math.max(freeAt, time);
    freeAt = start + ROOM[name];
    sounds.play(name, start - time);
  };
}

/**
 * Opens the audio at every touch or key of `page` (a document) and stops it while the page is hidden.
 * The function it gives stops the audio for another reason too, when called with true, until it is called with false.
 */
export function followPage({ page, sounds }) {
  let isHeld = false;
  const update = () => sounds.pause(isHeld || page.hidden);
  UNLOCKING.forEach((name) => page.addEventListener(name, () => sounds.unlock(), true));
  page.addEventListener('visibilitychange', update);
  return (on) => {
    isHeld = on;
    update();
  };
}

/** Makes every one of `buttons` turn the sound on and off, save the choice and show it. */
export function setUpSoundSwitch({ buttons, store, sounds }) {
  const show = () => buttons.forEach((button) => {
    const { sound } = store.get();
    button.setAttribute('aria-label', sound ? 'Suono acceso' : 'Suono spento');
    button.classList.toggle('is-muted', !sound);
  });
  const toggle = () => {
    store.set({ ...store.get(), sound: !store.get().sound });
    sounds.setOn(store.get().sound);
    show();
  };
  buttons.forEach((button) => button.addEventListener('click', toggle));
  show();
}
