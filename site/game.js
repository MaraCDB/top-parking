import { createHintFinder } from './hint-finder.js';
import { createStore, nextLevel } from './save.js';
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

const play = createPlayScreen({
  root: document.querySelector('#game'),
  store,
  hintFinder,
  onEvent: () => {},
  onOpen: () => {},
});

play.start(nextLevel(store.get()) ?? 0);
