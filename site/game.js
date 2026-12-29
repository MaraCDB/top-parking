import { connectBackButton } from './back-button.js';
import { createControls } from './controls.js';
import { openStorage, readMode, saveForOffline, setUpFullScreen, startFrame } from './device.js';
import { listCatalog, startEmbedded } from './embed.js';
import { createSoundEvents, followPage, setUpSoundSwitch } from './game-sounds.js';
import { createHintFinder } from './hint-finder.js';
import { createNavigation } from './navigation.js';
import { createStore, repairState } from './save.js';
import { createAlbumScreen } from './screens/album.js';
import { createHomeScreen } from './screens/home.js';
import { createLevelsScreen } from './screens/levels.js';
import { createPlayScreen } from './screens/play.js';
import { findHint } from './search.js';
import { createSounds } from './sounds.js';

const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)');

function buildGame({ mode, store, isSoundOn, isMotionReduced, onExit, onMove = () => {} }) {
  const hintFinder = createHintFinder({
    createWorker: () => new Worker(new URL('./hint-worker.js', import.meta.url), { type: 'module' }),
    findHint,
  });
  const sounds = createSounds({ createContext: () => new AudioContext(), isOn: isSoundOn });
  const holdSounds = followPage({ page: document, sounds });

  const mains = Object.fromEntries(['home', 'game', 'levels', 'album'].map((name) => [name, document.querySelector(`#${name}`)]));
  const screens = {};
  const navigation = createNavigation({
    show(shown) {
      Object.entries(mains).forEach(([name, main]) => { main.hidden = name !== shown; });
      onMove();
    },
    screens,
  });

  screens.home = createHomeScreen({ root: mains.home, store, mode, onPlay: navigation.openLevels, onExit, onBox: onMove });
  screens.levels = createLevelsScreen({ root: mains.levels, store, onChoose: navigation.startLevel, onHome: navigation.openHome, onAlbum: navigation.openAlbumFromLevels });
  screens.play = createPlayScreen({ root: mains.game, store, hintFinder, isMotionReduced, onEvent: createSoundEvents({ sounds }), onOpen: navigation.openFromGame });
  screens.album = createAlbumScreen({ root: mains.album, store, onFence: (fence) => store.set({ ...store.get(), fence }), onBack: navigation.closeAlbum });

  return { mains, screens, navigation, sounds, holdSounds };
}

function createKeyPress({ navigation, sounds }) {
  const controls = createControls({ root: document, goBack: navigation.goBack });
  return (key) => {
    sounds.unlock();
    controls.press(key);
  };
}

function startOwnGame(mode) {
  const store = createStore({ storage: openStorage() });
  const game = buildGame({ mode, store, isSoundOn: store.get().sound, isMotionReduced: () => REDUCED_MOTION.matches, onMove: () => followScreens() });
  const followScreens = connectBackButton({ history, listen: (type, listener) => window.addEventListener(type, listener), navigation: game.navigation });
  setUpSoundSwitch({ buttons: soundButtons, store, sounds: game.sounds });
  window.isLevelUnderway = () => game.navigation.isLevelUnderway;
  if (mode !== 'console') return;
  document.documentElement.classList.add('is-screen');
  window.pressConsoleKey = createKeyPress(game);
}

function startGame({ state, sound, reducedMotion, onChange, onExit }) {
  const store = createStore({ storage: null, onChange });
  store.set(repairState(state));
  document.documentElement.classList.toggle('is-motion-reduced', reducedMotion);
  const game = buildGame({ mode: 'embedded', store, isSoundOn: sound, isMotionReduced: () => reducedMotion || REDUCED_MOTION.matches, onExit });
  const { mains, screens, holdSounds } = game;
  let focused = null;
  let animations = [];
  document.body.inert = false;

  return {
    getState: store.get,
    press: createKeyPress(game),
    pause(on) {
      holdSounds(on);
      if (on) {
        focused = document.activeElement;
        document.body.inert = true;
        if (!mains.game.hidden) screens.play.pause();
        animations = document.getAnimations();
        animations.forEach((animation) => animation.pause());
        return;
      }
      document.body.inert = false;
      animations.forEach((animation) => animation.play());
      focused?.focus({ preventScroll: true });
      if (!mains.game.hidden) screens.play.unpause();
    },
  };
}

const mode = readMode({ hash: location.hash, isTop: window === window.top });
const soundButtons = document.querySelectorAll('.sound');
setUpFullScreen({ button: document.querySelector('#fullscreen'), mode });
document.querySelector('#lab').hidden = mode !== 'page';
saveForOffline({ mode, protocol: location.protocol, serviceWorker: navigator.serviceWorker });
if (mode === 'embedded') {
  document.body.inert = true;
  soundButtons.forEach((button) => { button.hidden = true; });
  startEmbedded({
    host: window.parent,
    origin: location.origin,
    listen: (type, listener) => window.addEventListener(type, listener),
    catalog: listCatalog(),
    startGame,
    timers: window,
  });
} else if (mode !== 'page' || !startFrame()) startOwnGame(mode);
