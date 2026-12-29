/** Where the chosen frame is saved. */
export const FRAME_KEY = 'top-parking.frame';

const PHONE_QUERY = '(min-width: 560px) and (min-height: 560px) and (hover: hover) and (pointer: fine)';
const CONSOLE_QUERY = '(min-width: 1120px) and (min-height: 560px) and (hover: hover) and (pointer: fine)';
const INSTALLED_QUERY = '(display-mode: fullscreen), (display-mode: standalone)';
const RELOAD_DELAY = 500;
const FRAME_HTML = `<div id="outside"></div>
<div id="versions" role="group" aria-label="Cornice"><button type="button" data-choice="phone"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>Telefono</button><button type="button" data-choice="console"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6.5 10v4M4.5 12h4M17.5 11v.1M15.5 13.5v.1"/></svg>Console</button></div>
<div id="device"><div class="side"><div class="cross"><button type="button" data-key="ArrowUp" aria-label="Su"></button><button type="button" data-key="ArrowLeft" aria-label="Sinistra"></button><i></i><button type="button" data-key="ArrowRight" aria-label="Destra"></button><button type="button" data-key="ArrowDown" aria-label="Giù"></button></div></div><iframe id="screen" title="Top Parking" src="index.html#console"></iframe><div class="side"><div class="letters"><button type="button" data-key="a" aria-label="A, scegli">A</button><button type="button" data-key="b" aria-label="B, indietro">B</button></div></div></div>`;

/** Where the game is: a page of its own, the screen of the drawn frame, or inside another game. The address counts only inside an iframe. */
export function readMode({ hash, isTop }) {
  if (isTop) return 'page';
  if (hash === '#incorporato') return 'embedded';
  return hash === '#console' ? 'console' : 'page';
}

/**
 * Registers the offline copy of the game, only from the page of its own: on a computer that page holds the frame, and its copy serves the screen too.
 * A local file, a browser without service workers and a refusal are ignored.
 */
export const saveForOffline = ({ mode, protocol, serviceWorker }) => {
  if (mode === 'page' && protocol.startsWith('http')) serviceWorker?.register('sw.js').catch(() => {});
};

/** The storage of the browser, or null when it is blocked. */
export function openStorage() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** The frame saved for the computer: 'console' unless 'phone' was chosen. */
export function readFrame(storage) {
  try {
    return storage.getItem(FRAME_KEY) === 'phone' ? 'phone' : 'console';
  } catch {
    return 'console';
  }
}

/** Saves the chosen frame; a blocked storage is ignored. */
export function writeFrame(storage, frame) {
  try {
    storage.setItem(FRAME_KEY, frame);
  } catch {
    return;
  }
}

/** True when the full-screen button makes sense: the browser allows it, the game is a page of its own and does not already fill the screen. */
export const offersFullScreen = ({ enabled, mode, installed, full }) => Boolean(enabled) && mode === 'page' && !installed && !full;

/** Makes `button` fill the screen, and hides it when it would be useless. */
export function setUpFullScreen({ button, mode }) {
  const installed = matchMedia(INSTALLED_QUERY);
  const update = () => {
    button.hidden = !offersFullScreen({ enabled: document.fullscreenEnabled, mode, installed: installed.matches, full: document.fullscreenElement });
  };
  button.addEventListener('click', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}));
  installed.addEventListener('change', update);
  document.addEventListener('fullscreenchange', update);
  update();
}

/**
 * True when the page has to start again to add or remove the frame: the size of the window asks for it, full screen is off and no level is under way.
 */
export const needsReload = ({ isFramed, canFrame, full, isLevelUnderway }) => canFrame !== isFramed && !full && !isLevelUnderway;

/**
 * On a computer with a window large enough, draws the phone or the console with the game inside, in an iframe, and returns true.
 * Otherwise returns false: the game has to start in this page. The page reloads when the window crosses that size, as told by `needsReload`.
 */
export function startFrame() {
  const canFrame = matchMedia(PHONE_QUERY);
  const isFramed = canFrame.matches;
  const find = (selector) => document.querySelector(selector);
  let reloadTimer;
  canFrame.addEventListener('change', () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      const gameWindow = find('#screen')?.contentWindow ?? window;
      const isLevelUnderway = Boolean(gameWindow.isLevelUnderway?.());
      if (needsReload({ isFramed, canFrame: canFrame.matches, full: document.fullscreenElement, isLevelUnderway })) location.reload();
    }, RELOAD_DELAY);
  });
  if (!isFramed) return false;

  const canChoose = matchMedia(CONSOLE_QUERY);
  const storage = openStorage();
  let choice = readFrame(storage);
  document.body.insertAdjacentHTML('beforeend', FRAME_HTML);
  find('#outside').append(find('#lab'), find('#fullscreen'));

  const apply = () => {
    const frame = canChoose.matches ? choice : 'phone';
    document.body.dataset.frame = frame;
    find('#versions').hidden = !canChoose.matches;
    document.querySelectorAll('[data-choice]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.choice === frame)));
  };
  document.querySelectorAll('[data-choice]').forEach((button) => button.addEventListener('click', () => {
    choice = button.dataset.choice;
    writeFrame(storage, choice);
    apply();
  }));
  document.querySelectorAll('[data-key]').forEach((button) => {
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => find('#screen').contentWindow.pressConsoleKey?.(button.dataset.key));
  });
  canChoose.addEventListener('change', apply);
  apply();
  return true;
}
