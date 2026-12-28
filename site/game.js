import { createHintFinder } from './hint-finder.js';
import { createStore, nextLevel } from './save.js';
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

const screens = Object.fromEntries(['home', 'game', 'levels'].map((name) => [name, document.querySelector(`#${name}`)]));
const store = createStore({ storage: openStorage() });
const hintFinder = createHintFinder({
  createWorker: () => new Worker(new URL('./hint-worker.js', import.meta.url), { type: 'module' }),
  findHint,
});

let isAttemptWaiting = false;

const show = (shown) => Object.entries(screens).forEach(([name, screen]) => { screen.hidden = name !== shown; });

const openHome = () => {
  show('home');
  home.focus();
};

const openLevels = ({ fromGame }) => {
  isAttemptWaiting = fromGame;
  show('levels');
  levels.render();
};

const startLevel = (index) => {
  show('game');
  play.start(index);
};

const play = createPlayScreen({
  root: screens.game,
  store,
  hintFinder,
  onEvent: () => {},
  onOpen(name) {
    play.stop();
    if (name === 'home') openHome();
    else openLevels({ fromGame: true });
  },
});

const levels = createLevelsScreen({
  root: screens.levels,
  store,
  onChoose: startLevel,
  onBack() {
    if (!isAttemptWaiting) {
      openHome();
      return;
    }
    show('game');
    play.resume();
  },
});

const home = createHomeScreen({
  root: screens.home,
  onPlay() {
    const index = nextLevel(store.get());
    if (index === null) openLevels({ fromGame: false });
    else startLevel(index);
  },
});
