import { LANDSCAPE_HEIGHT, PORTRAIT_HEIGHT, drawScene } from '../art/scene.js';
import { resetState } from '../save.js';
import { createResetBox } from './reset-box.js';

const WIDE_RATIO = 1.8;

function fitScene(scene, button) {
  const { width, height } = scene.getBoundingClientRect();
  if (!width || !height) return;
  const isLandscape = width > height * WIDE_RATIO;
  const unitsPerPixel = (isLandscape ? LANDSCAPE_HEIGHT : PORTRAIT_HEIGHT) / height;
  scene.innerHTML = drawScene({
    isLandscape,
    width: Math.round(width * unitsPerPixel),
    buttonWidth: button.offsetWidth * unitsPerPixel,
  });
}

/** The first screen, inside `root`: city, car park, link to the Lab, start again; `onPlay` is called by "Gioca". Inside another game there is "Torna in città", which calls `onExit`, and no start again. `onBox` is called every time the box that asks before starting again opens or closes. */
export function createHomeScreen({ root, store, mode, onPlay, onExit, onBox }) {
  const scene = root.querySelector('#scene');
  const playButton = root.querySelector('#play');
  new ResizeObserver(() => fitScene(scene, playButton)).observe(scene);
  playButton.addEventListener('click', () => onPlay());
  const leaveButton = root.querySelector('#leave');
  leaveButton.hidden = mode !== 'embedded';
  leaveButton.addEventListener('click', () => onExit());

  const focus = () => playButton.focus({ preventScroll: true });
  const resetBox = createResetBox({
    root,
    onReset() {
      store.set(resetState(store.get()));
      focus();
    },
    onToggle: onBox,
  });
  resetBox.setOffered(mode !== 'embedded');

  return {
    /** Puts the keyboard on "Gioca". */
    focus,
    get isBoxOpen() { return resetBox.isOpen; },
    /** Closes the box that asks before starting again; returns false when it was not open. */
    closeBox() {
      if (!resetBox.isOpen) return false;
      resetBox.close();
      return true;
    },
  };
}
