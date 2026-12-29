import { createControls } from './controls.js';
import { openStorage, readMode, setUpFullScreen, startFrame } from './device.js';
import { createSoundEvents, followPage, setUpSoundSwitch } from './game-sounds.js';
import { createHintFinder } from './hint-finder.js';
import { createNavigation } from './navigation.js';
import { createStore } from './save.js';
import { createAlbumScreen } from './screens/album.js';
import { createHomeScreen } from './screens/home.js';
import { createLevelsScreen } from './screens/levels.js';
import { createPlayScreen } from './screens/play.js';
import { findHint } from './search.js';
import { createSounds } from './sounds.js';

function startGame(mode) {
  const store = createStore({ storage: mode === 'embedded' ? null : openStorage() });
  const hintFinder = createHintFinder({
    createWorker: () => new Worker(new URL('./hint-worker.js', import.meta.url), { type: 'module' }),
    findHint,
  });
  const sounds = createSounds({ createContext: () => new AudioContext(), isOn: store.get().sound });
  const soundButtons = document.querySelectorAll('.sound');
  followPage({ page: document, sounds });
  setUpSoundSwitch({ buttons: soundButtons, store, sounds });
  soundButtons.forEach((button) => { button.hidden = mode === 'embedded'; });

  const mains = Object.fromEntries(['home', 'game', 'levels', 'album'].map((name) => [name, document.querySelector(`#${name}`)]));
  const screens = {};
  const navigation = createNavigation({
    show: (shown) => Object.entries(mains).forEach(([name, main]) => { main.hidden = name !== shown; }),
    screens,
  });

  screens.home = createHomeScreen({ root: mains.home, store, mode, onPlay: navigation.openLevels });
  screens.levels = createLevelsScreen({ root: mains.levels, store, onChoose: navigation.startLevel, onHome: navigation.openHome, onAlbum: navigation.openAlbumFromLevels });
  screens.play = createPlayScreen({ root: mains.game, store, hintFinder, onEvent: createSoundEvents({ sounds }), onOpen: navigation.openFromGame });
  screens.album = createAlbumScreen({ root: mains.album, store, onFence: (fence) => store.set({ ...store.get(), fence }), onBack: navigation.closeAlbum });

  document.querySelector('#lab').hidden = mode !== 'page';
  if (mode !== 'console') return;
  document.documentElement.classList.add('is-screen');
  const controls = createControls({ root: document, goBack: navigation.goBack });
  window.pressConsoleKey = (key) => {
    sounds.unlock();
    controls.press(key);
  };
}

const mode = readMode({ hash: location.hash, isTop: window === window.top });
setUpFullScreen({ button: document.querySelector('#fullscreen'), mode });
if (mode !== 'page' || !startFrame()) startGame(mode);
