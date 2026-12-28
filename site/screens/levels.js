import { LEVELS } from '../levels.js';
import { isLevelOpen, nextLevel } from '../save.js';

const TICK = '<svg class="mark is-tick" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-7"/></svg>';
const PADLOCK = '<svg class="mark is-padlock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3"/><rect x="5" y="11" width="14" height="10" rx="3"/></svg>';

function levelButton(state, { id }, index) {
  const isFinished = Boolean(state.levels[id]);
  const isOpen = isLevelOpen(state, index);
  const [status, mark] = isFinished ? ['finito', TICK] : isOpen ? ['da fare', ''] : ['chiuso', PADLOCK];
  return `<button type="button" data-level="${index}" class="${isOpen && !isFinished ? 'is-todo' : ''}" aria-label="Livello ${index + 1}, ${status}"${isOpen ? '' : ' aria-disabled="true"'}>${index + 1}${mark}</button>`;
}

/** The buttons of all the levels: finished with a tick, to do with the number alone, closed with a padlock. */
export function levelsHtml(state) {
  return LEVELS.map((level, index) => levelButton(state, level, index)).join('');
}

/** The list of the levels, inside `root`; `onChoose(index)` gets an open level, `onBack` leaves the list. */
export function createLevelsScreen({ root, store, onChoose, onBack }) {
  const grid = root.querySelector('#level-grid');
  grid.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (button && button.getAttribute('aria-disabled') !== 'true') onChoose(Number(button.dataset.level));
  });
  root.querySelector('#levels-back').addEventListener('click', () => onBack());
  return {
    /** Draws the list again and puts the keyboard on the level to play. */
    render() {
      grid.innerHTML = levelsHtml(store.get());
      grid.children[nextLevel(store.get()) ?? 0].focus();
    },
  };
}
