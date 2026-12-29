import { createHintFinder } from './hint-finder.js';
import { createNavigation } from './navigation.js';
import { createStore } from './save.js';
import { createHomeScreen } from './screens/home.js';
import { createLevelsScreen } from './screens/levels.js';
import { createPlayScreen } from './screens/play.js';
import { findHint } from './search.js';

function openStorage() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

const store = createStore({ storage: openStorage() });
const hintFinder = createHintFinder({
  createWorker: () => new Worker(new URL('./hint-worker.js', import.meta.url), { type: 'module' }),
  findHint,
});

const mains = Object.fromEntries(['home', 'game', 'levels'].map((name) => [name, document.querySelector(`#${name}`)]));
const screens = {};
const navigation = createNavigation({
  show: (shown) => Object.entries(mains).forEach(([name, main]) => { main.hidden = name !== shown; }),
  screens,
});

screens.home = createHomeScreen({ root: mains.home, onPlay: navigation.openFromHome });
screens.levels = createLevelsScreen({ root: mains.levels, store, onChoose: navigation.startLevel, onBack: navigation.leaveLevels });
screens.play = createPlayScreen({ root: mains.game, store, hintFinder, onEvent: () => {}, onOpen: navigation.openFromGame });
