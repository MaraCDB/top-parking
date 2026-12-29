import { FENCES } from '../art/fences.js';
import { PADLOCK, TICK } from '../art/marks.js';
import { drawSticker } from '../art/stickers.js';
import { PAGES, describe, isFenceWon, isWon } from '../awards.js';

const POSTS = [0, 1, 2];

function stickerItem(state, award) {
  const { id, title, text } = award;
  const hasWon = isWon(state, award);
  return `<li${hasWon ? ' class="is-won"' : ''}>${drawSticker(id)}<b>${title}</b><span>${hasWon ? `Vinta! ${text}` : describe(state, award)}</span>${hasWon ? TICK : PADLOCK}</li>`;
}

function fenceStrip(state, fence) {
  const { name, post } = FENCES[fence];
  const hasWon = isFenceWon(state, fence);
  const isUsed = state.fence === fence;
  const wonText = isUsed ? 'È intorno al parcheggio' : 'Recinto vinto!';
  const posts = POSTS.map((index) => `<g transform="translate(${index * 70} 0) scale(.9)">${post(index)}</g>`).join('');
  const button = `<button type="button" data-fence="${isUsed ? 'hedge' : fence}">${isUsed ? 'Torna alla siepe' : 'Usalo'}</button>`;
  return `<div id="fence"${hasWon ? ' class="is-won"' : ''}><svg viewBox="-42 -42 224 84" aria-hidden="true">${posts}</svg><p><b>${name}</b>${hasWon ? wonText : 'Completa la pagina per vincere il recinto'}</p>${hasWon ? button : PADLOCK}</div>`;
}

/** One page of the album: tabs, six stickers with what is missing for each, and the fence of the page. */
export function albumHtml(state, pageIndex) {
  const { name, color, fence, awards } = PAGES[pageIndex];
  const count = awards.filter((award) => isWon(state, award)).length;
  const tabs = PAGES.map((page, index) => `<button type="button" data-page="${index}" aria-pressed="${index === pageIndex}">${page.name}</button>`).join('');
  return `<div class="page" style="--page:${color}"><header><h1>${name}</h1><p>${count} di ${awards.length}</p></header><nav aria-label="Pagine dell’album">${tabs}</nav><ul>${awards.map((award) => stickerItem(state, award)).join('')}</ul>${fenceStrip(state, fence)}</div>`;
}

/** The album, inside `root`; `onFence(name)` gets the fence to use from now on, `onBack` leaves the album. */
export function createAlbumScreen({ root, store, onFence, onBack }) {
  const page = root.querySelector('#album-page');
  let shownPage = 0;

  const render = (focused) => {
    page.innerHTML = albumHtml(store.get(), shownPage);
    page.querySelector(focused).focus({ preventScroll: true });
  };

  page.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    if (button.dataset.fence) {
      onFence(button.dataset.fence);
      render('[data-fence]');
      return;
    }
    shownPage = Number(button.dataset.page);
    render('[aria-pressed="true"]');
  });
  root.querySelector('#close-album').addEventListener('click', () => onBack());

  return {
    /** Shows the page with this index, or the last one seen. */
    open(pageIndex = shownPage) {
      shownPage = pageIndex;
      render('[aria-pressed="true"]');
      scrollTo(0, 0);
    },
  };
}
