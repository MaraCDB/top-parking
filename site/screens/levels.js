import { drawLevelsScene } from '../art/levels-scene.js';
import { PADLOCK, TARGET, TICK } from '../art/marks.js';
import { LANDSCAPE_HEIGHT, PORTRAIT_HEIGHT } from '../art/scene.js';
import { LEVELS } from '../levels.js';
import { isLevelOpen, nextLevel } from '../save.js';

const SCENE_PART = 0.54;
const GROUP_SIZE = 5;

function levelButton(state, { id }, index) {
  const finished = state.levels[id];
  const isFinished = Boolean(finished);
  const isOpen = isLevelOpen(state, index);
  const done = finished?.exact ? ['finito con il minor numero di mosse', TICK + TARGET] : ['finito', TICK];
  const [status, mark] = isFinished ? done : isOpen ? ['da fare', ''] : ['chiuso', PADLOCK];
  const group = `group-${Math.floor(index / GROUP_SIZE) + 1}`;
  return `<button type="button" data-level="${index}" class="${group}${isOpen && !isFinished ? ' is-todo' : ''}" aria-label="Livello ${index + 1}, ${status}"${isOpen ? '' : ' aria-disabled="true"'}>${index + 1}${mark}</button>`;
}

/** The buttons of all the levels, coloured in groups of five: finished with a tick, and a target when done in the fewest moves without help, to do with the number alone, closed with a padlock. */
export function levelsHtml(state) {
  return LEVELS.map((level, index) => levelButton(state, level, index)).join('');
}

function fitScene(root, grid) {
  const { width, height, top } = root.getBoundingClientRect();
  if (!width) return;
  const box = grid.getBoundingClientRect();
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const scale = (width > height ? LANDSCAPE_HEIGHT : PORTRAIT_HEIGHT) / (innerHeight * SCENE_PART);
  root.querySelector('#levels-scene').innerHTML = drawLevelsScene({
    width: width * scale,
    height: height * scale,
    horizon: (root.querySelector('#levels-city').getBoundingClientRect().bottom - top) * scale,
    lot: {
      left: box.left * scale,
      right: box.right * scale,
      top: (box.top - top) * scale,
      bottom: (box.bottom - top) * scale,
      columns,
      rows: LEVELS.length / columns,
    },
  });
}

/** The list of the levels, inside `root`; `onChoose(index)` gets an open level, `onHome` and `onAlbum` leave the list. */
export function createLevelsScreen({ root, store, onChoose, onHome, onAlbum }) {
  const grid = root.querySelector('#level-grid');
  new ResizeObserver(() => fitScene(root, grid)).observe(root);
  grid.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (button && button.getAttribute('aria-disabled') !== 'true') onChoose(Number(button.dataset.level));
  });
  root.querySelector('#levels-home').addEventListener('click', () => onHome());
  root.querySelector('#levels-album').addEventListener('click', () => onAlbum());
  return {
    /** Draws the list again and puts the keyboard on the level to play. */
    render() {
      grid.innerHTML = levelsHtml(store.get());
      grid.children[nextLevel(store.get()) ?? 0].focus();
    },
  };
}
