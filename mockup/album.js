import { PAGES, isWon, describe } from './awards.js';
import { drawSticker } from './stickers.js';
import { FENCES } from './fences.js';

/** Fills the album section; `show(stats)` redraws it with the current totals, `onFence(name)` gets the chosen fence or null for the hedge. */
export function createAlbum(section, onFence) {
  let fenceName = null;
  let pageIndex = 0;
  let isPreview = false;
  let stats;
  section.innerHTML = `<header><h1></h1><p></p><nav aria-label="Pagine dell’album">${PAGES.map(({ name }) => `<button type="button">${name}</button>`).join('')}</nav></header><ul></ul><div id="fence"><svg viewBox="-42 -42 224 84" aria-hidden="true"></svg><p></p><button type="button"></button></div><button type="button" id="preview">Prova: tutte vinte</button>`;
  const tabs = [...section.querySelectorAll('nav button')];
  const preview = section.querySelector('#preview');
  const fence = section.querySelector('#fence');
  const fenceButton = fence.querySelector('button');
  const render = () => {
    const { name, color, awards } = PAGES[pageIndex];
    const wins = awards.map((award) => isPreview || isWon(stats, award));
    section.style.setProperty('--page', color);
    section.querySelector('h1').textContent = name;
    section.querySelector('header p').textContent = `${wins.filter(Boolean).length} di ${awards.length}`;
    section.querySelector('ul').innerHTML = awards.map((award, index) => `<li class="${wins[index] ? 'is-won' : ''}">${drawSticker(award.id)}<b>${award.title}</b><span>${wins[index] ? `Vinta! ${award.text}` : describe(stats, award)}</span></li>`).join('');
    const isFull = wins.every(Boolean);
    fence.classList.toggle('is-won', isFull);
    fence.querySelector('svg').innerHTML = [0, 1, 2].map((i) => `<g transform="translate(${i * 70} 0) scale(.9)">${FENCES[name].post(i)}</g>`).join('');
    fence.querySelector('p').innerHTML = `<b>${FENCES[name].name}</b>${isFull ? 'Recinto vinto!' : 'Completa la pagina per vincere il recinto'}`;
    fenceButton.hidden = !isFull && fenceName !== name;
    fenceButton.textContent = fenceName === name ? 'Torna alla siepe' : 'Usalo';
    tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(index === pageIndex)));
    preview.setAttribute('aria-pressed', String(isPreview));
  };
  tabs.forEach((tab, index) => tab.addEventListener('click', () => { pageIndex = index; render(); }));
  preview.addEventListener('click', () => { isPreview = !isPreview; render(); });
  fenceButton.addEventListener('click', () => {
    const { name } = PAGES[pageIndex];
    fenceName = fenceName === name ? null : name;
    onFence(fenceName);
    render();
  });
  return {
    show(current, awardId) {
      stats = current;
      const found = PAGES.findIndex(({ awards }) => awards.some(({ id }) => id === awardId));
      if (found >= 0) pageIndex = found;
      render();
    },
  };
}
