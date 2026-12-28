const find = (selector) => document.querySelector(selector);
const isTop = window === window.top;
const DIRECTIONS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const STORAGE_KEY = 'topparking.frame';

let chosen = null;
let isCarrying = false;
let hint = '';
let hiddenText = '';
const say = (text) => {
  const message = find('#message');
  if (message.classList.contains('is-win')) return;
  if (message.textContent !== hint) hiddenText = message.textContent;
  hint = text;
  message.textContent = text;
};
const clearHint = () => {
  if (hint && find('#message').textContent === hint) find('#message').textContent = hiddenText;
};
const choose = (element) => {
  chosen?.classList.remove('is-chosen', 'is-held');
  clearHint();
  isCarrying = false;
  chosen = element;
  chosen?.classList.add('is-chosen');
  chosen?.scrollIntoView({ block: 'nearest' });
};
const targets = () => [...document.querySelectorAll('button, a[href], .vehicle:not([tabindex="-1"])')].filter((element) => !element.disabled && element.getAttribute('aria-disabled') !== 'true' && element.getClientRects().length);
const centerOf = (element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x + width / 2, y + height / 2];
};
const nameOf = (vehicle) => vehicle.getAttribute('aria-label').split(',')[0];

function move(key) {
  const [down, right] = DIRECTIONS[key];
  if (isCarrying) {
    chosen.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    if (chosen.getAttribute('tabindex') === '-1') choose(null);
    return;
  }
  const list = targets();
  if (!list.includes(chosen)) {
    choose(list.find((element) => element.matches('#play, .vehicle')) ?? list[0]);
  } else {
    const [startX, startY] = centerOf(chosen);
    const ahead = list.map((element) => {
      const [x, y] = centerOf(element);
      const along = (x - startX) * right + (y - startY) * down;
      return { element, along, distance: along + Math.abs((x - startX) * down + (y - startY) * right) * 2.2 };
    }).filter(({ along }) => along > 6).sort((one, other) => one.distance - other.distance);
    if (ahead.length) choose(ahead[0].element);
  }
  if (chosen?.matches('.vehicle')) say(`${nameOf(chosen)}: premi A per scegliere.`);
}

function pressA() {
  if (!targets().includes(chosen)) return move('ArrowRight');
  if (!chosen.matches('.vehicle')) return chosen.click();
  isCarrying = !isCarrying;
  chosen.classList.toggle('is-held', isCarrying);
  return isCarrying ? say(`${nameOf(chosen)}: muovi con la croce, poi premi A.`) : clearHint();
}

function pressB() {
  if (isCarrying) return pressA();
  choose(null);
  if (!find('#album').hidden) return find('#open-album').click();
  return find('#game').hidden ? undefined : find('#go-home').click();
}

window.pressConsoleKey = (key) => {
  if (key === 'a') pressA();
  else if (key === 'b') pressB();
  else move(key);
};
addEventListener('pointerdown', () => choose(null), true);

function startFrame() {
  const canFrame = matchMedia('(min-width: 560px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');
  const canChoose = matchMedia('(min-width: 1120px) and (min-height: 560px) and (hover: hover) and (pointer: fine)');
  const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  let choice = 'console';
  try { choice = localStorage.getItem(STORAGE_KEY) ?? choice; } catch { choice = 'console'; }
  document.body.insertAdjacentHTML('beforeend', `<div id="outside" hidden></div>
<div id="versions" role="group" aria-label="Cornice" hidden><button type="button" data-choice="phone"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>Telefono</button><button type="button" data-choice="console"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6.5 10v4M4.5 12h4M17.5 11v.1M15.5 13.5v.1"/></svg>Console</button></div>
<div id="device" hidden><div class="side"><div class="cross"><button type="button" data-key="ArrowUp" aria-label="Su"></button><button type="button" data-key="ArrowLeft" aria-label="Sinistra"></button><i></i><button type="button" data-key="ArrowRight" aria-label="Destra"></button><button type="button" data-key="ArrowDown" aria-label="Giù"></button></div></div><iframe id="screen" title="Top Parking"></iframe><div class="side"><div class="letters"><button type="button" data-key="a" aria-label="A, scegli">A</button><button type="button" data-key="b" aria-label="B, indietro">B</button></div></div></div>`);
  const screen = find('#screen');
  const apply = () => {
    const isFramed = canFrame.matches;
    if (isFramed) document.body.dataset.frame = canChoose.matches && choice === 'console' ? 'console' : 'phone';
    else delete document.body.dataset.frame;
    find('#device').hidden = !isFramed;
    find('#outside').hidden = !isFramed;
    find('#versions').hidden = !canChoose.matches;
    if (isFramed && !screen.getAttribute('src')) screen.src = 'index.html#incorporato';
    (isFramed ? find('#outside') : find('#bar')).append(find('#lab'), find('#fullscreen'));
    document.querySelectorAll('[data-choice]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.choice === document.body.dataset.frame)));
    find('#fullscreen').hidden = !document.fullscreenEnabled || Boolean(document.fullscreenElement) || installed.matches;
  };
  find('#versions').addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    choice = button.dataset.choice;
    try { localStorage.setItem(STORAGE_KEY, choice); } catch { choice = button.dataset.choice; }
    apply();
  });
  document.querySelectorAll('[data-key]').forEach((button) => button.addEventListener('click', () => screen.contentWindow.pressConsoleKey?.(button.dataset.key)));
  find('#fullscreen').addEventListener('click', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}));
  [canFrame, canChoose, installed].forEach((query) => query.addEventListener('change', apply));
  document.addEventListener('fullscreenchange', apply);
  apply();
}

if (isTop) startFrame();
else find('#bar').hidden = true;
