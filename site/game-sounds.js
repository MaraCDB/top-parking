import { soundOf } from './sounds.js';

const UNLOCKING = ['click', 'pointerup', 'touchend', 'keydown'];
const ROOM = { drop: 0.15, home: 0.45, barrier: 0.65, leave: 1, win: 1.5, sticker: 0.5 };
const DROP_GAP = 0.1;

/**
 * Turns the events of the game into sounds. `now` gives the time in seconds.
 * Taking and leaving a vehicle sound at once; everything else waits for the sound before it, so that each one is heard.
 */
export function createSoundEvents({ sounds, now = () => performance.now() / 1000 }) {
  let freeAt = 0;
  let droppedAt = -Infinity;

  return (name, { kind } = {}) => {
    const time = now();
    if (name === 'pick') {
      freeAt = time;
      sounds.play(soundOf(kind));
      return;
    }
    if (name === 'drop') {
      if (time - droppedAt < DROP_GAP) return;
      droppedAt = time;
      freeAt = Math.max(freeAt, time + ROOM.drop);
      sounds.play('drop');
      return;
    }
    const start = Math.max(freeAt, time);
    freeAt = start + ROOM[name];
    sounds.play(name, start - time);
  };
}

/** Opens the audio at every touch or key of `page` (a document) and stops it while the page is hidden. */
export function followPage({ page, sounds }) {
  UNLOCKING.forEach((name) => page.addEventListener(name, () => sounds.unlock(), true));
  page.addEventListener('visibilitychange', () => sounds.pause(page.hidden));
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
