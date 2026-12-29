import { LANDSCAPE_HEIGHT, PORTRAIT_HEIGHT, drawScene } from '../art/scene.js';
import { hasProgress, resetState } from '../save.js';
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

function setUpFullscreen(button) {
  const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  const update = () => {
    button.hidden = !document.fullscreenEnabled || Boolean(document.fullscreenElement) || installed.matches;
  };
  button.addEventListener('click', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}));
  installed.addEventListener('change', update);
  document.addEventListener('fullscreenchange', update);
  update();
}

/** The first screen, inside `root`: city, car park, link to the Lab, full screen, start again (not inside another game); `onPlay` is called by "Gioca". */
export function createHomeScreen({ root, store, mode, onPlay }) {
  const scene = root.querySelector('#scene');
  const playButton = root.querySelector('#play');
  new ResizeObserver(() => fitScene(scene, playButton)).observe(scene);
  setUpFullscreen(root.querySelector('#fullscreen'));
  playButton.addEventListener('click', () => onPlay());

  const offerReset = () => resetBox.setOffered(mode !== 'embedded' && hasProgress(store.get()));
  const focus = () => {
    offerReset();
    playButton.focus({ preventScroll: true });
  };
  const resetBox = createResetBox({
    root,
    onReset() {
      store.set(resetState(store.get()));
      focus();
    },
  });
  offerReset();

  return {
    /** Puts the keyboard on "Gioca". */
    focus,
  };
}
